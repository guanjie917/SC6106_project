# NFT Mini Marketplace DApp (SC6106)

这是一个用于 SC6106 课程作业演示的 NFT mini-marketplace，基于 **Flask + Solidity + MetaMask + Web3.js**。

## 功能

- Mint NFT（铸造）
- List NFT（上架）
- Buy NFT（购买）
- 查看在售 NFT（Market）
- 查看我的 NFT（My NFTs）

## 目录结构

```text
NFT/
├── app.py
├── contracts/
│   └── NFTMarketplace.sol
├── templates/
│   ├── base.html
│   ├── index.html
│   ├── mint.html
│   └── my.html
└── static/
    ├── css/
    │   ├── tokens.css
    │   └── app.css
    └── js/
        ├── config.js
        ├── wallet.js
        ├── contract.js
        └── pages/
            ├── index.js
            ├── mint.js
            └── my.js
```

## 环境要求

- Python 3.9+
- MetaMask 浏览器钱包
- Sepolia 测试网 ETH
- Remix IDE（用于部署合约）

## 本地运行

在仓库根目录执行：

```bash
python3 app.py
```

打开浏览器访问：

- `http://127.0.0.1:5055/`

## Render.com 部署

本项目已经补齐了 Render 所需的最小配置：

- `requirements.txt`
- `render.yaml`
- `app.py` 已支持 Render 提供的 `PORT`

推荐部署方式：

1. 把当前项目推送到 GitHub 仓库
2. 登录 Render，选择 `New +` -> `Blueprint`
3. 连接你的 GitHub 仓库
4. Render 会自动识别仓库根目录下的 `render.yaml`
5. 确认创建一个 `Python` Web Service
6. 等待构建完成，拿到形如 `https://xxx.onrender.com` 的公网地址

如果你不用 Blueprint，也可以手动创建 `Web Service`，关键配置如下：

- Runtime: `Python 3`
- Build Command: `pip install -r requirements.txt`
- Start Command: `gunicorn app:app`
- Health Check Path: `/healthz`

部署成功后，浏览器访问 Render 域名，确认页面能正常打开。

## 手机上通过 MetaMask 测试

老师要求这一项，建议按下面顺序完成：

1. 在电脑浏览器中先部署并确认 Render 地址可访问
2. 在手机安装并登录 MetaMask
3. 在 MetaMask 中切换到 `Sepolia`
4. 如果看不到测试网，先开启 `Show test networks`
5. 在 MetaMask 内置浏览器中打开你的 Render 地址
6. 点击页面上的 `Connect Wallet`
7. 在顶部输入并保存你部署后的合约地址
8. 在手机上完成一次真实演示流程：
   - `Mint`
   - `List`
   - 用另一个钱包地址 `Buy`

注意：

- 必须使用 **MetaMask App 内置浏览器** 打开 DApp，不要用手机 Safari/Chrome 直接打开，否则通常无法注入钱包
- 购买流程要用 **第二个钱包地址**，不能卖家自己买自己的 NFT
- 两个地址都需要有少量 `Sepolia ETH`

## 建议的验收展示

给老师演示时，建议直接展示以下内容：

1. Render 公网地址可以正常打开
2. 手机 MetaMask 内置浏览器可以连接钱包
3. 保存合约地址后能读取 Market / My NFTs
4. 用账号 A 完成 Mint 和 List
5. 切换到账号 B 完成 Buy
6. 页面状态和链上交易都能对应上

## 合约部署（Remix）

1. 打开 Remix 并导入：`NFT/contracts/NFTMarketplace.sol`
2. 编译 Solidity（`^0.8.20`）
3. 在 `Deploy & Run` 选择：`Injected Provider - MetaMask`
4. MetaMask 切换到 **Sepolia** 网络
5. 部署后复制合约地址

## 前端连接步骤

1. 启动本地 Flask
2. 打开页面后点击 `Connect Wallet`
3. 在顶部 `Contract Address` 输入部署地址并 `Save`
4. 按以下流程测试：
   - 在 `Mint` 页面铸造 NFT
   - 在 `My NFTs` 页面上架
   - 在 `Market` 页面购买

## 演示流程建议（作业视频）

1. 展示合约代码中的：
   - `events`、`modifiers`、`mappings`、`require`
2. 展示 MetaMask 连接与网络校验
3. 演示 Mint -> List -> Buy 全流程
4. 展示购买成功后：
   - listing 状态变化
   - NFT 所有权变化
   - 交易哈希（MetaMask/区块浏览器）

## 常见问题

### 1) 页面提示“请切换到 Sepolia”
请在 MetaMask 切换到 Sepolia 网络。

### 2) 页面提示“请先填写并保存正确的合约地址”
请确认地址是 `0x` 开头、共 42 位，并且是本次部署的合约地址。

### 3) 交易失败（revert）
常见原因：
- 非持有者上架
- 重复上架同一 token
- 购买金额与价格不一致

## 说明

- 本项目为课程作业演示版本，重点是满足作业要求与稳定演示。
- 未引入 Hardhat/数据库/后端中转等扩展组件。
