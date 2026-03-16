# 🏀 NBA DFS Lineup Optimizer

NBA 每日梦幻体育阵容优化工具 - 帮助你在薪资限制下找到得分最高的阵容组合。

## 功能特性

- 📁 **CSV 导入** - 快速导入球员数据
- 🎯 **智能优化** - 贪心算法 + 局部搜索优化
- 🎨 **现代界面** - 响应式设计，使用简单
- 💾 **阵容导出** - 支持 CSV/JSON 格式导出
- ⚙️ **灵活配置** - 支持 DraftKings 和 FanDuel 平台

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动服务

```bash
npm start
```

### 打开浏览器

访问 `http://localhost:3000`

## CSV 数据格式

导入的 CSV 文件需要包含以下字段：

```csv
Name,Position,Salary,ProjectedPoints,Team,Opponent
Stephen Curry,PG,8500,52.3,GSW,LAL
Luka Doncic,PG,10000,58.7,DAL,PHO
...
```

### 字段说明

| 字段 | 必需 | 说明 | 示例 |
|------|------|------|------|
| Name | ✅ | 球员姓名 | Stephen Curry |
| Position | ✅ | 位置 (PG/SG/SF/PF/C/G/F/UTIL) | PG |
| Salary | ✅ | 薪资 (美元，整数) | 8500 |
| ProjectedPoints | ✅ | 预计得分 (浮点数) | 52.3 |
| Team | ❌ | 球队 | GSW |
| Opponent | ❌ | 对手 | LAL |

## 使用说明

1. **导入数据** - 拖拽或选择 CSV 文件，或点击"加载示例数据"
2. **配置约束** - 选择平台和薪资上限
3. **优化阵容** - 点击"开始优化"按钮
4. **导出结果** - 下载优化后的阵容

## 优化算法

- **贪心算法** - 按得分/薪资比优先选择高效球员
- **局部搜索** - 通过交换球员进一步优化阵容

## 技术栈

- **后端**: Node.js + Express
- **前端**: Vanilla JavaScript (无框架)
- **样式**: CSS3

## 项目结构

```
nba-dfs-optimizer/
├── package.json
├── server.js              # Express 服务器
├── optimizer.js           # 优化算法
├── public/
│   ├── index.html         # 主页面
│   ├── app.js             # 前端逻辑
│   └── style.css          # 样式
├── docs/
│   └── MVP-REQUIREMENTS.md
└── README.md
```

## License

MIT
