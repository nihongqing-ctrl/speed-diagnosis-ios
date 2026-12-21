# 速诊引擎 iOS 打包说明

## 一、准备

1. 把本目录（`ios-app/`）和上一级的 `deploy/site/` 一起推到 GitHub 私有仓库
2. 仓库结构需为：

```
你的仓库/
├── deploy/site/          # 网页资源（index.html、app.js、data/、assets/）
└── ios-app/              # 本目录
```

## 二、触发构建

推送到 `main` 分支后，GitHub 会自动运行 `Build iOS IPA`：

1. 打开仓库 → **Actions** 标签
2. 等待 “Build iOS IPA” 变绿（约 10-15 分钟）
3. 点进任务 → 页面底部 **Artifacts** → 下载 `unsigned-ipa`

解压后得到 `speed-diagnosis-unsigned.ipa`。

## 三、自签安装（不需要开发者账号）

1. 电脑装 **Sideloadly**（Windows 可用）
2. iPhone 用数据线连电脑
3. Sideloadly 里选择 IPA → 填你的 Apple ID → Start
4. iPhone 设置 → 通用 → VPN与设备管理 → 信任你的证书

**注意**：
- 免费 Apple ID 签名的 App **7 天过期**，到期需重新签
- 同一账号最多同时装 3 个自签 App
- 首次安装需要一个 App 专用密码（Apple ID 官网生成）

## 四、常见问题

**构建报 “No signing certificate”**
→ 正常。我们是故意不签名，产出的就是未签名 IPA，由 Sideloadly 签。

**App 打开白屏**
→ 检查 `www/` 是否包含 `index.html`；确认 `scripts/copy-web.js` 复制成功。

**数据没带上**
→ `deploy/site/data/` 里的 `.json.gz` 必须一起复制，Capacitor 会把整个 `www/` 打进 App。
