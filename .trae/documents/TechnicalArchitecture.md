## 1. 架构设计

```mermaid
flowchart LR
    subgraph "浏览器端"
        A["React 18 UI 层"] --> B["Zustand 状态管理"]
        B --> C["Konva.js Canvas 渲染层"]
        B --> D["实时计算引擎"]
        D --> E["火力覆盖计算 (离屏 Canvas)"]
        D --> F["DPS / 突破时间计算"]
        G["IndexedDB (idb 库)"] <--> B
    end
    subgraph "数据模型"
        H["方案 Schema"]
        I["器械 Schema"]
        J["攻城单位 Schema"]
    end
    H --> G
    I --> H
    J --> H
```

## 2. 技术描述

- **前端框架**：React 18 + TypeScript 5 + Vite 5
- **初始化工具**：vite-init (react-ts 模板)
- **Canvas 库**：konva + react-konva
- **状态管理**：zustand
- **路由**：react-router-dom（单页应用，两个路由：`/` 单方案推演、`/compare` 方案对比）
- **样式**：tailwindcss 3
- **IndexedDB 封装**：idb（轻量级 Promise 封装）
- **图标**：lucide-react
- **后端**：无（纯前端应用）
- **数据库**：浏览器 IndexedDB

## 3. 路由定义

| 路由 | 页面组件 | 用途 |
|-------|---------|------|
| `/` | `DefensePlanner.tsx` | 单方案城防推演主页面 |
| `/compare` | `SchemeCompare.tsx` | 两套方案并排对比页面 |

## 4. 数据模型

### 4.1 TypeScript 类型定义

```typescript
// 器械类型
type WeaponType = 'crossbow' | 'jiche' | 'zhuanshe';

// 单个守城器械
interface Weapon {
  id: string;
  type: WeaponType;
  x: number;           // 沿城墙的横向位置 (0-100 百分比)
  y: number;           // 城墙高度位置 (0-100 百分比)
  range: number;       // 射程 (像素)
  fireRate: number;    // 射速 (发/秒)
  damage: number;      // 单发威力
  angle: number;       // 朝向角度 (度，0=水平向右，-90=垂直向上)
  spread: number;      // 扇形覆盖角度 (度)
}

// 攻城单位类型
type AttackType = 'ladder' | 'battering_ram' | 'mound';

// 单个攻城单位
interface AttackUnit {
  id: string;
  type: AttackType;
  position: number;    // 沿城墙的位置 (0-100)
  height: number;      // 攻击高度 (云梯/土山)
  hp: number;          // 生命值
}

// 一套方案
interface DefenseScheme {
  id?: number;          // IndexedDB 主键
  name: string;
  createdAt: number;
  updatedAt: number;
  wallHeight: number;   // 城墙高度
  wallWidth: number;    // 城墙宽度
  weapons: Weapon[];
  attacks: AttackUnit[];
}

// 实时计算结果
interface SimulationStats {
  coveragePercent: number;
  totalDPS: number;
  breakthroughTime: Record<AttackType, number>;
  heatmapData: Uint8ClampedArray;  // 离屏 Canvas 像素数据
}
```

### 4.2 IndexedDB 设计

数据库名：`mozi_defense`，版本：1

| 对象仓库 | 主键 | 索引 |
|---------|------|------|
| `schemes` | `id` (自增) | `name`, `updatedAt` |

## 5. 核心算法

### 5.1 火力覆盖热力图算法（性能关键）

**目标**：在器械数量 ≤ 50 时，重绘延迟 < 50ms。

**方案**：使用离屏 Canvas + 半透明扇形叠加 + 像素读取优化。

1. 初始化固定尺寸离屏 Canvas（如 800x400），与主画布比例一致。
2. 对每个器械，计算其扇形覆盖区域（由 `range`、`angle`、`spread` 决定）。
3. 在离屏 Canvas 上用固定半透明单色填充扇形（`rgba(255, 100, 0, 0.08)`），叠加次数越多颜色越深。
4. 通过 `getImageData` 读取像素数据做覆盖率统计。
5. 将离屏 Canvas 直接绘制到主画布上，避免重复计算。

**复杂度**：O(n)，n 为器械数，每个器械只画一次扇形，无需逐像素计算。

### 5.2 DPS 和突破时间计算

- 单个器械 DPS = `fireRate * damage`
- 总 DPS = Σ 所有器械 DPS
- 攻城单位突破时间 = `unitHP / (覆盖该单位的所有器械 DPS之和)`
- 若单位不在任何器械覆盖范围内，突破时间视为极短（0.5 秒表示即刻突破）

### 5.3 覆盖率计算

遍历离屏 Canvas 像素，统计 alpha > 阈值的像素数占比。为提速可每隔 N 个像素采样一次（如 N=4，精度足够）。

## 6. 项目目录结构

```
src/
├── components/
│   ├── canvas/
│   │   ├── DefenseCanvas.tsx      # 主画布 (Konva Stage)
│   │   ├── WallLayer.tsx          # 城墙层
│   │   ├── WeaponLayer.tsx        # 器械层
│   │   ├── HeatmapLayer.tsx       # 火力覆盖热力图层
│   │   └── AttackLayer.tsx        # 攻城单位层
│   ├── panels/
│   │   ├── WeaponPanel.tsx        # 器械参数调节面板
│   │   ├── AttackPanel.tsx        # 攻城单位设置面板
│   │   ├── StatsPanel.tsx         # 实时数据面板
│   │   └── SchemePanel.tsx        # 方案管理面板
│   └── compare/
│       └── CompareView.tsx        # 双方案对比视图
├── hooks/
│   ├── useSimulation.ts           # 实时计算 Hook
│   └── useIndexedDB.ts            # IndexedDB 操作 Hook
├── store/
│   └── useDefenseStore.ts         # Zustand 全局状态
├── utils/
│   ├── heatmap.ts                 # 热力图计算
│   ├── geometry.ts                # 几何计算 (扇形、碰撞)
│   └── simulation.ts              # DPS、突破时间计算
├── types/
│   └── index.ts                   # 全局类型定义
├── pages/
│   ├── DefensePlanner.tsx         # 主页面
│   └── SchemeCompare.tsx          # 对比页面
├── App.tsx
├── main.tsx
└── index.css
```

## 7. 性能优化策略

1. **参数防抖**：滑块 `input` 事件不做防抖，直接触发状态更新；Canvas 重绘使用 `requestAnimationFrame` 合并。
2. **离屏 Canvas 缓存**：仅当器械参数或位置变化时才重绘离屏热力图，其他情况直接复用。
3. **Zustand 选择器**：组件只订阅自己需要的状态片段，避免不必要的重渲染。
4. **Konva 图形缓存**：城墙等静态元素使用 `layer.cache()` 提升绘制性能。
5. **像素采样**：覆盖率统计时降采样（每 4x4 像素取 1 个），精度损失可忽略。
