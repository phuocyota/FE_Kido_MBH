#!/bin/bash
set -e

git pull
# Cài bằng pnpm (store dùng chung, tiết kiệm dung lượng); package-lock.json vẫn là nguồn chuẩn
pnpm import && pnpm install --frozen-lockfile --allow-build=esbuild --allow-build=canvas --config.strict-dep-builds=false
npm run build

sudo rm -rf /var/www/fe.parent.kidocanteent.kidoedu.vn/*
sudo cp -r dist/* /var/www/fe.parent.kidocanteent.kidoedu.vn/

sudo nginx -t
sudo systemctl reload nginx

echo "Deploy xong"