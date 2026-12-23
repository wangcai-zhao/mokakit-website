#!/usr/bin/env bash
# ============================================================
# 旺财个人站子域配置（在 MokaKit 服务器 58.87.68.151 上执行 · 幂等）
#
# 服务器实况（2026-12-10 核实）：
#   - 证书工具是 certbot 2.9.0（不是 acme.sh），ECDSA，webroot 认证
#   - 主域证书 = /etc/letsencrypt/live/mokakit.com/（4 域 SAN，不含子域）
#   - nginx 证书路径 /etc/nginx/ssl/mokakit.com/* 均为指向 live 的软链
#   - 续期：certbot.timer（systemd，每 12h）+ 全局 deploy hook
#           /etc/letsencrypt/renewal-hooks/deploy/99-nginx-reload.sh（自动 reload nginx）
#   => 子域证书用 certbot 单独签一张后，续期/Reload 全自动，无需额外配置
#
# 设计原则：
#   - 绝不覆盖主域证书 /etc/nginx/ssl/mokakit.com/*，也不改主域 renewal 配置
#   - 绝不改动 /etc/nginx/conf.d/mokakit.conf 与 /etc/nginx/mokakit-ssl.conf
#   - 只新增一个独立文件 /etc/nginx/conf.d/wangcai-subdomain.conf，回滚只需删它
#   - 子域证书直接引用 letsencrypt live 软链（续期自动跟随），不自建拷贝
#   - 分阶段上线：先 80-only 供 ACME HTTP-01 验证，签完证书再切 443，
#     避免中途 nginx -t 失败拖累主站
#
# 用法：
#   bash setup-wangcai-subdomain.sh --preflight   # 只读检查（DNS / certbot / 静态文件 / 主站回归）
#   bash setup-wangcai-subdomain.sh --stage1      # 装 80-only 配置（出内容 + 放行 ACME 挑战）
#   bash setup-wangcai-subdomain.sh --cert        # 用 certbot 单独签发子域证书
#   bash setup-wangcai-subdomain.sh --stage2      # 装 80→HTTPS + 443 正式配置
#   bash setup-wangcai-subdomain.sh --all         # 以上全套（DNS 生效后一条龙）
#   bash setup-wangcai-subdomain.sh --selftest    # 只读自测（子域 / 证书 / canonical / 主站回归）
#   bash setup-wangcai-subdomain.sh --rollback    # 摘掉子域 nginx 配置（不动静态文件与主站）
#
# 换子域名：SUB=bi1uyz.mokakit.com bash setup-wangcai-subdomain.sh --all
# ============================================================
set -euo pipefail

SUB="${SUB:-wangcai.mokakit.com}"
WEBROOT="${WEBROOT:-/var/www/wangcai}"
CONF="/etc/nginx/conf.d/wangcai-subdomain.conf"
LIVE="/etc/letsencrypt/live/$SUB"
DEPLOY_HOOK="/etc/letsencrypt/renewal-hooks/deploy/99-nginx-reload.sh"
CERTBOT="${CERTBOT:-/usr/bin/certbot}"
SERVER_IP="${SERVER_IP:-58.87.68.151}"
ACTION="${1:---preflight}"

c_ok()   { printf '\033[32m  OK  %s\033[0m\n' "$*"; }
c_warn() { printf '\033[33m  !!  %s\033[0m\n' "$*"; }
c_err()  { printf '\033[31m  XX  %s\033[0m\n' "$*"; }
c_head() { printf '\n\033[1m%s\033[0m\n' "$*"; }

# 统一状态码探测：-4 强制 IPv4，失败只返回单个 000
# 修复 2026-12-10：此前 --resolve 未限定 IPv4 时 curl 会走 [::1] 命中不到子域
# server，加上 `|| echo 000` 把 000 拼成 000000，造成 HTTPS 假警报。
# 用法：httpcode <URL> [额外 curl 参数...]
httpcode() {
  local url="$1"; shift
  local code
  code="$(curl -4 -s -o /dev/null -w '%{http_code}' "$@" "$url" 2>/dev/null)" || code="000"
  printf '%s' "$code"
}

# ------------------------------------------------------------
# nginx 配置模板（quoted heredoc 保护 $uri / $request_uri 不被 shell 展开）
# ------------------------------------------------------------
conf_stage1() {
  cat > "$CONF" <<'NGINX'
# 旺财个人站子域 · 阶段1：HTTP-only，供 Let's Encrypt HTTP-01 验证
# 由 setup-wangcai-subdomain.sh 生成，勿手工编辑；--rollback 可一键摘除
server {
    listen      80;
    listen      [::]:80;
    server_name __SUB__;

    root  __WEBROOT__;
    index index.html;
    charset utf-8;
    # trailingSlash: always，目录补斜杠时用相对跳转，避免暴露内网 IP
    absolute_redirect off;

    access_log /var/log/nginx/wangcai.access.log;
    error_log  /var/log/nginx/wangcai.error.log warn;

    location /.well-known/acme-challenge/ { root __WEBROOT__; }

    location /_astro/ {
        expires 1y;
        add_header Cache-Control "public, immutable" always;
        access_log off;
    }

    location / {
        try_files $uri $uri/ =404;
        add_header Cache-Control "public, max-age=0, must-revalidate" always;
    }

    location ~ /\.(?!well-known) { deny all; }
}
NGINX
  sed -i "s|__SUB__|$SUB|g; s|__WEBROOT__|$WEBROOT|g" "$CONF"
}

conf_stage2() {
  cat > "$CONF" <<'NGINX'
# 旺财个人站子域 · 正式配置（MokaKit 服务器）
# 由 setup-wangcai-subdomain.sh 生成；证书直接引用 letsencrypt live 软链
server {
    listen      80;
    listen      [::]:80;
    server_name __SUB__;
    root __WEBROOT__;
    absolute_redirect off;

    # 长期保留：后续 certbot 续期仍走 HTTP-01
    location /.well-known/acme-challenge/ { root __WEBROOT__; }
    location / { return 301 https://__SUB__$request_uri; }
}

server {
    listen      443 ssl http2;
    listen      [::]:443 ssl http2;
    server_name __SUB__;

    ssl_certificate     __LIVE__/fullchain.pem;
    ssl_certificate_key __LIVE__/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_ciphers         ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    ssl_session_cache   shared:SSL:10m;
    ssl_session_timeout 1d;

    root  __WEBROOT__;
    index index.html;
    charset utf-8;
    absolute_redirect off;

    access_log /var/log/nginx/wangcai.ssl.access.log;
    error_log  /var/log/nginx/wangcai.ssl.error.log warn;

    gzip on;
    gzip_vary on;
    gzip_comp_level 6;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml application/javascript
               application/json application/xml image/svg+xml
               application/rss+xml font/woff2;

    location /_astro/ {
        expires 1y;
        add_header Cache-Control "public, immutable" always;
        access_log off;
    }
    location = /favicon.svg { expires 7d; access_log off; }
    location = /robots.txt  { expires 1h; }
    location ~* ^/sitemap.*\.xml$ { expires 1h; }

    location / {
        # Astro build.format=directory，目录形如 /blog/index.html，try_files 天然适配
        try_files $uri $uri/ =404;
        add_header Cache-Control "public, max-age=0, must-revalidate" always;
    }

    location ~ /\.(?!well-known) { deny all; }
}
NGINX
  sed -i "s|__SUB__|$SUB|g; s|__WEBROOT__|$WEBROOT|g; s|__LIVE__|$LIVE|g" "$CONF"
}

reload_nginx() {
  if nginx -t 2>&1 | grep -q "successful"; then
    systemctl reload nginx
    c_ok "nginx -t 通过，已 reload"
  else
    c_err "nginx -t 失败，未 reload（主站不受影响）"
    nginx -t
    return 1
  fi
}

# ------------------------------------------------------------
# 只读预检
# ------------------------------------------------------------
do_preflight() {
  c_head "预检（只读，不修改任何配置）  子域=$SUB"
  local dns_ok=0
  local resolved
  resolved="$(getent ahostsv4 "$SUB" 2>/dev/null | awk 'NR==1{print $1}' || true)"
  if [ -z "$resolved" ]; then
    c_warn "DNS 未生效：$SUB 暂无 A 记录（需在 DNSPod 添加 → $SERVER_IP）"
  elif [ "$resolved" = "$SERVER_IP" ]; then
    c_ok "DNS 已生效：$SUB → $resolved"
    dns_ok=1
  else
    c_warn "DNS 指向 $resolved，与期望 $SERVER_IP 不一致（可能尚未全网生效）"
  fi

  if [ -x "$CERTBOT" ]; then c_ok "certbot 就位：$($CERTBOT --version 2>&1 | head -1)"; else c_err "certbot 不存在：$CERTBOT"; fi
  if [ -f "$DEPLOY_HOOK" ]; then c_ok "全局续期钩子就位（子域证书续期后自动 reload nginx）：$DEPLOY_HOOK"; else c_warn "未发现全局 deploy hook，续期后需手动 reload nginx"; fi
  if [ -f "$WEBROOT/index.html" ]; then c_ok "静态文件就位：$WEBROOT/index.html"; else c_err "缺少 $WEBROOT/index.html（先跑 publish-subdomain.mjs --upload-only）"; fi
  if [ -f /etc/nginx/ssl/mokakit.com/fullchain.cer ]; then c_ok "主域证书仍在（本脚本不会改动它）"; else c_warn "主域证书未找到，请确认主站状态"; fi
  if [ -f "$LIVE/fullchain.pem" ]; then c_ok "子域证书已存在：$LIVE/fullchain.pem"; else c_warn "子域证书尚未签发"; fi
  if [ -f "$CONF" ]; then c_warn "子域 nginx 配置已存在（当前动作会覆盖它）：$CONF"; else c_ok "子域 nginx 配置尚未安装"; fi

  local main
  main="$(httpcode https://www.mokakit.com/ --resolve 'www.mokakit.com:443:127.0.0.1')"
  if [ "$main" = "200" ]; then c_ok "主站 www.mokakit.com 回归 200"; else c_warn "主站回归返回 $main"; fi

  echo "$dns_ok" > /tmp/wangcai-dns-ok
  return 0
}

# ------------------------------------------------------------
# 各阶段
# ------------------------------------------------------------
do_stage1() {
  c_head "阶段1：安装 80-only 配置（供 ACME HTTP-01 验证）"
  [ -f "$WEBROOT/index.html" ] || { c_err "缺少静态文件，先上传"; return 1; }
  conf_stage1
  reload_nginx
  local code
  code="$(httpcode "http://$SUB/" --resolve "$SUB:80:127.0.0.1")"
  if [ "$code" = "200" ]; then c_ok "子域 HTTP 自测 200（ACME 挑战文件可访问）"; else c_warn "子域 HTTP 自测返回 $code（DNS 未生效时属正常，签证书前需为 200）"; fi
}

do_cert() {
  c_head "签发子域证书（certbot 独立证书，不覆盖主域证书）"
  [ -x "$CERTBOT" ] || { c_err "certbot 不存在：$CERTBOT"; return 1; }
  [ -f "$CONF" ]    || { c_err "缺少 $CONF，请先跑 --stage1"; return 1; }
  local code
  code="$(httpcode "http://$SUB/" --resolve "$SUB:80:127.0.0.1")"
  [ "$code" = "200" ] || { c_err "HTTP-01 前置检查失败（$SUB 返回 $code），请确认 DNS 已全网生效且 --stage1 已装"; return 1; }

  # 复用已有 certbot 账户，ECDSA 与主域保持一致；证书名=子域名，落在 live/$SUB
  "$CERTBOT" certonly \
    --webroot -w "$WEBROOT" \
    -d "$SUB" \
    --cert-name "$SUB" \
    --key-type ecdsa \
    --non-interactive --agree-tos \
    --no-eff-email

  [ -f "$LIVE/fullchain.pem" ] || { c_err "签发后未找到 $LIVE/fullchain.pem"; return 1; }
  c_ok "证书已签发：$LIVE/fullchain.pem（主域证书原样未动）"
  c_ok "续期由 certbot.timer + 全局 deploy hook 自动完成，无需额外配置"
}

do_stage2() {
  c_head "阶段2：切换到 80→HTTPS + 443 正式配置"
  [ -f "$LIVE/fullchain.pem" ] || { c_err "缺少子域证书，请先跑 --cert"; return 1; }
  [ -f "$LIVE/privkey.pem" ]   || { c_err "缺少子域私钥，请先跑 --cert"; return 1; }
  conf_stage2
  reload_nginx
}

do_selftest() {
  c_head "自测（只读）"
  local https_code http_code main_code san canonical
  https_code="$(httpcode "https://$SUB/" --resolve "$SUB:443:127.0.0.1")"
  http_code="$(httpcode "http://$SUB/" --resolve "$SUB:80:127.0.0.1")"
  main_code="$(httpcode https://www.mokakit.com/ --resolve 'www.mokakit.com:443:127.0.0.1')"
  [ "$https_code" = "200" ] && c_ok "https://$SUB/ → 200" || c_warn "https://$SUB/ → $https_code"
  [ "$http_code" = "301" ]  && c_ok "http://$SUB/ → 301 跳 HTTPS" || c_warn "http://$SUB/ → $http_code"
  [ "$main_code" = "200" ]  && c_ok "主站 www.mokakit.com → 200（未受影响）" || c_warn "主站 → $main_code"
  if [ -f "$LIVE/fullchain.pem" ]; then
    san="$(openssl x509 -in "$LIVE/fullchain.pem" -noout -text 2>/dev/null | grep -A1 'Subject Alternative Name' | tail -1 | xargs)"
    c_ok "子域证书 SAN: $san"
  fi
  canonical="$(curl -4 -s --resolve "$SUB:443:127.0.0.1" "https://$SUB/" 2>/dev/null | grep -o '<link[^>]*rel="canonical"[^>]*>' | head -1 || true)"
  if [ -n "$canonical" ]; then c_ok "canonical: $canonical"; else c_warn "未抓到 canonical"; fi
}

do_rollback() {
  c_head "回滚：摘除子域 nginx 配置（静态文件与主站保持不动）"
  if [ -f "$CONF" ]; then rm -f "$CONF"; c_ok "已删除 $CONF"; else c_warn "$CONF 不存在，无需删除"; fi
  reload_nginx
  c_ok "回滚完成。静态文件仍在 $WEBROOT，证书仍在 $LIVE"
}

case "$ACTION" in
  --preflight)  do_preflight ;;
  --stage1)     do_stage1 ;;
  --cert)       do_cert ;;
  --stage2)     do_stage2 ;;
  --selftest)   do_selftest ;;
  --rollback)   do_rollback ;;
  --all)
    do_preflight
    dns_ok="$(cat /tmp/wangcai-dns-ok 2>/dev/null || echo 0)"
    [ "$dns_ok" = "1" ] || { c_err "DNS 未生效，已中止（未修改任何配置）。生效后重跑 --all"; exit 3; }
    do_stage1
    do_cert
    do_stage2
    do_selftest
    c_head "完成：https://$SUB/"
    ;;
  *)
    c_err "未知动作：$ACTION"
    echo "可用：--preflight | --stage1 | --cert | --stage2 | --selftest | --rollback | --all"
    exit 1
    ;;
esac
