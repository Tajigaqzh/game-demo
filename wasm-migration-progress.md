# Tetris WASM 迁移进度

## 目标

将 `src/game/tetrisBot.ts` 的完整候选分析和落子决策迁移到 Rust WASM，由 WASM 直接返回最终的旋转角度、横向位置和操作序列。

## 当前状态

### 已完成

- [x] 创建 Rust WASM crate
- [x] 添加 `wasm-bindgen`
- [x] 添加 `serde` 和 `serde-wasm-bindgen`
- [x] 实现基础旋转枚举
- [x] 实现横向位置枚举
- [x] 实现方块下落模拟
- [x] 实现基础消行统计
- [x] 实现最高高度统计
- [x] 实现普通空洞统计
- [x] 配置 `wasm-pack` 构建脚本
- [x] 将构建产物输出到 `src/wasm`
- [x] 配置 `pnpm dev`、`pnpm start`、`pnpm build` 自动构建 WASM

### 未完成

- [x] 迁移 aggregate height
- [x] 迁移 bumpiness
- [ ] 迁移 sealed holes 和可达空洞分析
- [ ] 迁移 covered wells 和 deepest well
- [ ] 迁移 unsupported 和 support
- [ ] 迁移局部落点高度
- [ ] 迁移空洞修补评分
- [ ] 迁移消行奖励和高度危险区评分
- [ ] 迁移高度达到 7 后的消行优先规则
- [ ] 迁移高度无法降低时的最小增高规则
- [ ] 迁移下一块前瞻评分
- [ ] 迁移最终候选比较逻辑
- [ ] 让 WASM 直接返回最终 `BotPlan`
- [ ] 将 `useTetrisGame` 切换到 WASM 决策入口
- [ ] 添加 WASM 结果版本校验
- [ ] 对比 TypeScript 和 Rust 在相同棋盘上的决策结果
- [ ] 运行构建和运行时验证

## 当前接口

Rust 当前导出：

```ts
analyze_candidates(input): Candidate[]
```

目标接口：

```ts
choose_bot_move(input): {
  rotation: number
  x: number
  commands: ('rotate' | 'left' | 'right')[]
  score: number
}
```

## 构建检查

```powershell
pnpm wasm:build
pnpm build
```

构建产物应位于：

```text
src/wasm/
```

## 验收标准

- Rust WASM 和 TypeScript 在相同棋盘、方块和评分规则下返回相同最终落点。
- 高度达到 7 后，只要存在消行候选就不选择不消行候选。
- 没有消行候选时选择增高最少的落点。
- 旧版本 WASM 结果不会覆盖新方块的决策。
- Vite 开发和生产构建都会自动生成 WASM 产物。
