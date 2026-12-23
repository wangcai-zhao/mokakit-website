#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""MokaKit 域名 DNSPod 记录管理（只读查询 / 幂等新增子域 A 记录）

用法:
  python dnspod-record.py --list
  python dnspod-record.py --add wangcai 58.87.68.151

凭证: 直接复用 ~/.tccli/default.credential（tccli 标准格式，不打印密钥）
签名: 腾讯云 TC3-HMAC-SHA256，直连 dnspod.tencentcloudapi.com
"""
import argparse
import datetime
import hashlib
import hmac
import json
import os
import sys
import time
import urllib.error
import urllib.request

CRED = os.path.join(os.path.expanduser("~"), ".tccli", "default.credential")
HOST = "dnspod.tencentcloudapi.com"
SERVICE = "dnspod"
VERSION = "2021-03-23"


def load_cred():
    with open(CRED, "r", encoding="utf-8") as f:
        d = json.load(f)
    sid = d.get("secretId") or d.get("SecretId")
    skey = d.get("secretKey") or d.get("SecretKey")
    token = d.get("token") or d.get("Token") or ""
    if not sid or not skey:
        raise SystemExit("credential 缺少 secretId/secretKey")
    return sid, skey, token


def call(action, params, sid, skey, token):
    payload = json.dumps(params, separators=(",", ":"), ensure_ascii=False)
    ts = int(time.time())
    date = datetime.datetime.fromtimestamp(ts, datetime.timezone.utc).strftime("%Y-%m-%d")
    canonical_headers = "content-type:application/json; charset=utf-8\nhost:" + HOST + "\n"
    signed_headers = "content-type;host"
    hashed_payload = hashlib.sha256(payload.encode("utf-8")).hexdigest()
    canonical_request = "\n".join(
        ["POST", "/", "", canonical_headers, signed_headers, hashed_payload]
    )
    algo = "TC3-HMAC-SHA256"
    scope = "{}/{}/tc3_request".format(date, SERVICE)
    string_to_sign = "\n".join(
        [algo, str(ts), scope, hashlib.sha256(canonical_request.encode("utf-8")).hexdigest()]
    )

    def hs(key, msg):
        return hmac.new(key, msg.encode("utf-8"), hashlib.sha256).digest()

    k_date = hs(("TC3" + skey).encode("utf-8"), date)
    k_service = hs(k_date, SERVICE)
    k_signing = hs(k_service, "tc3_request")
    sig = hmac.new(k_signing, string_to_sign.encode("utf-8"), hashlib.sha256).hexdigest()
    auth = "{} Credential={}/{}, SignedHeaders={}, Signature={}".format(
        algo, sid, scope, signed_headers, sig
    )
    headers = {
        "Authorization": auth,
        "Content-Type": "application/json; charset=utf-8",
        "Host": HOST,
        "X-TC-Action": action,
        "X-TC-Timestamp": str(ts),
        "X-TC-Version": VERSION,
    }
    if token:
        headers["X-TC-Token"] = token
    req = urllib.request.Request(
        "https://" + HOST, data=payload.encode("utf-8"), headers=headers, method="POST"
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return {"_http_error": e.code, "body": e.read().decode("utf-8", "replace")}


def unwrap(raw):
    return raw.get("Response", raw)


def list_records(domain, sid, skey, token):
    r = unwrap(call("DescribeRecordList", {"Domain": domain, "Limit": 100}, sid, skey, token))
    if "Error" in r:
        print("API ERROR:", json.dumps(r["Error"], ensure_ascii=False))
        return None
    records = r.get("RecordList", [])
    info = r.get("RecordCountInfo", {})
    print("域名 {} 记录数 {}（本次返回 {} 条）:".format(domain, info.get("TotalCount", "?"), len(records)))
    for x in records:
        print("  #{:<8} {:<22} {:<6} {:<24} TTL={:<6} line={} status={}".format(
            x.get("RecordId", ""), x.get("Name", ""), x.get("Type", ""),
            x.get("Value", ""), x.get("TTL", ""), x.get("Line", ""), x.get("Status", "")
        ))
    return records


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--domain", default="mokakit.com")
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--add", nargs=2, metavar=("SUB", "IP"))
    ap.add_argument("--ttl", type=int, default=600)
    a = ap.parse_args()
    sid, skey, token = load_cred()

    if a.list:
        return 0 if list_records(a.domain, sid, skey, token) is not None else 1

    if a.add:
        sub, ip = a.add
        records = list_records(a.domain, sid, skey, token)
        if records is None:
            return 1
        existing = [x for x in records if x.get("Name") == sub and x.get("Type") == "A"]
        if existing:
            print("已存在 A 记录：{}.{} -> {}（幂等跳过，未修改）".format(
                sub, a.domain, existing[0].get("Value")))
            return 0
        r = unwrap(call("CreateRecord", {
            "Domain": a.domain, "SubDomain": sub, "RecordType": "A",
            "RecordLine": "默认", "Value": ip, "TTL": a.ttl,
        }, sid, skey, token))
        if "Error" in r:
            print("新增失败:", json.dumps(r["Error"], ensure_ascii=False))
            return 1
        print("已新增：{}.{}  A -> {}  RecordId={}  TTL={}".format(
            sub, a.domain, ip, r.get("RecordId"), a.ttl))
        return 0

    ap.print_help()
    return 0


if __name__ == "__main__":
    sys.exit(main())
