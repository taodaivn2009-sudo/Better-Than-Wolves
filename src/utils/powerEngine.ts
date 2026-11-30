import { GridCell, GridNodeType, PluginConfigState, SolvedCellState } from '../types/plugin';

export const GRID_ROWS = 7;
export const GRID_COLS = 10;

export interface MachinePowerRequirement {
  power: number;
  rpm: number;
  labelVi: string;
  labelEn: string;
}

export const NODE_REQUIREMENTS: Record<GridNodeType, MachinePowerRequirement> = {
  empty: { power: 0, rpm: 0, labelVi: 'Trống', labelEn: 'Empty' },
  windmill: { power: 0, rpm: 0, labelVi: 'Wind Mill', labelEn: 'Wind Mill' },
  waterwheel: { power: 0, rpm: 0, labelVi: 'Water Wheel', labelEn: 'Water Wheel' },
  handcrank: { power: 0, rpm: 0, labelVi: 'Hand Crank', labelEn: 'Hand Crank' },
  axle: { power: 2, rpm: 0, labelVi: 'Axle', labelEn: 'Axle' },
  gearbox: { power: 4, rpm: 0, labelVi: 'Gearbox', labelEn: 'Gearbox' },
  clutch: { power: 2, rpm: 0, labelVi: 'Clutch', labelEn: 'Clutch' },
  junction: { power: 5, rpm: 0, labelVi: 'Junction', labelEn: 'Junction' },
  millstone: { power: 20, rpm: 15, labelVi: 'Mill Stone', labelEn: 'Mill Stone' },
  saw: { power: 35, rpm: 25, labelVi: 'Mechanical Saw', labelEn: 'Mechanical Saw' },
  bellows: { power: 20, rpm: 15, labelVi: 'Bellows', labelEn: 'Bellows' },
  pulley: { power: 30, rpm: 20, labelVi: 'Pulley', labelEn: 'Pulley' },
  screwpump: { power: 25, rpm: 20, labelVi: 'Screw Pump', labelEn: 'Screw Pump' },
  planter: { power: 10, rpm: 10, labelVi: 'Auto Planter', labelEn: 'Auto Planter' },
};

export function createEmptyGrid(): GridCell[][] {
  return Array.from({ length: GRID_ROWS }, (_, row) =>
    Array.from({ length: GRID_COLS }, (_, col) => ({
      row,
      col,
      type: 'empty' as GridNodeType,
      redstonePowered: false,
      sails: 6,
      waterFlow: 4,
      obstructed: false,
    }))
  );
}

export interface FactoryPreset {
  id: string;
  nameVi: string;
  nameEn: string;
  descVi: string;
  descEn: string;
  build: () => GridCell[][];
}

export const FACTORY_PRESETS: FactoryPreset[] = [
  {
    id: 'windmill_bakery',
    nameVi: 'Xưởng Xay Gió & Cưa Gỗ',
    nameEn: 'Windmill Flour & Sawmill',
    descVi: 'Wind Mill (6 Sail) -> Axle -> Gearbox -> Clutch -> Mill Stone + Mechanical Saw',
    descEn: 'Wind Mill (6 Sails) -> Axle -> Gearbox -> Clutch -> Mill Stone + Mechanical Saw',
    build: () => {
      const g = createEmptyGrid();
      g[3][1] = { ...g[3][1], type: 'windmill', sails: 6, obstructed: false };
      g[3][2] = { ...g[3][2], type: 'axle' };
      g[3][3] = { ...g[3][3], type: 'axle' };
      g[3][4] = { ...g[3][4], type: 'gearbox' };
      g[2][4] = { ...g[2][4], type: 'axle' };
      g[1][4] = { ...g[1][4], type: 'millstone' };
      g[3][5] = { ...g[3][5], type: 'clutch', redstonePowered: false };
      g[3][6] = { ...g[3][6], type: 'junction' };
      g[3][7] = { ...g[3][7], type: 'axle' };
      g[3][8] = { ...g[3][8], type: 'saw' };
      g[4][6] = { ...g[4][6], type: 'axle' };
      g[5][6] = { ...g[5][6], type: 'bellows' };
      return g;
    },
  },
  {
    id: 'waterwheel_irrigation',
    nameVi: 'Trạm Thủy Lực & Nông Trại Tự Động',
    nameEn: 'Waterwheel & Automated Farm',
    descVi: 'Water Wheel (4 dòng chảy) vận hành Screw Pump, Planter và Pulley nâng nông sản',
    descEn: 'Water Wheel (4 flow blocks) driving Screw Pump, Auto Planter, and Pulley hoist',
    build: () => {
      const g = createEmptyGrid();
      g[4][1] = { ...g[4][1], type: 'waterwheel', waterFlow: 4 };
      g[4][2] = { ...g[4][2], type: 'axle' };
      g[4][3] = { ...g[4][3], type: 'junction' };
      g[3][3] = { ...g[3][3], type: 'axle' };
      g[2][3] = { ...g[2][3], type: 'screwpump' };
      g[4][4] = { ...g[4][4], type: 'axle' };
      g[4][5] = { ...g[4][5], type: 'gearbox' };
      g[4][6] = { ...g[4][6], type: 'planter' };
      g[5][5] = { ...g[5][5], type: 'axle' };
      g[6][5] = { ...g[6][5], type: 'pulley' };
      return g;
    },
  },
  {
    id: 'loop_guard_test',
    nameVi: 'Kiểm Tra Bảo Vệ Vòng Lặp (Cycle Guard)',
    nameEn: 'Infinite Loop Protection Test',
    descVi: 'Mạch kín Gearbox/Axle vòng tròn chứng minh không tạo năng lượng vô hạn',
    descEn: 'Closed Gearbox/Axle ring proving DFS cycle detection prevents infinite power',
    build: () => {
      const g = createEmptyGrid();
      g[3][1] = { ...g[3][1], type: 'windmill', sails: 4 };
      g[3][2] = { ...g[3][2], type: 'axle' };
      g[3][3] = { ...g[3][3], type: 'gearbox' };
      g[2][3] = { ...g[2][3], type: 'axle' };
      g[2][4] = { ...g[2][4], type: 'gearbox' };
      g[2][5] = { ...g[2][5], type: 'axle' };
      g[3][5] = { ...g[3][5], type: 'gearbox' };
      g[4][5] = { ...g[4][5], type: 'axle' };
      g[4][4] = { ...g[4][4], type: 'gearbox' };
      g[4][3] = { ...g[4][3], type: 'axle' };
      g[3][6] = { ...g[3][6], type: 'axle' };
      g[3][7] = { ...g[3][7], type: 'millstone' };
      return g;
    },
  },
  {
    id: 'overload_test',
    nameVi: 'Kiểm Tra Quá Tải Hand Crank',
    nameEn: 'Hand Crank Overload Test',
    descVi: 'Hand Crank (25 Power) nối 2 Mechanical Saw (70 Power) kích hoạt cảnh báo quá tải',
    descEn: 'Hand Crank (25 Power) wired to 2 Mechanical Saws (70 Power) triggering overload protection',
    build: () => {
      const g = createEmptyGrid();
      g[3][2] = { ...g[3][2], type: 'handcrank' };
      g[3][3] = { ...g[3][3], type: 'axle' };
      g[3][4] = { ...g[3][4], type: 'junction' };
      g[2][4] = { ...g[2][4], type: 'saw' };
      g[4][4] = { ...g[4][4], type: 'saw' };
      g[3][5] = { ...g[3][5], type: 'millstone' };
      return g;
    },
  },
];

export interface NetworkSummary {
  totalGeneratedPower: number;
  totalLoad: number;
  activeMachines: number;
  stalledMachines: number;
  loopCount: number;
  overloadedNetworks: number;
  solved: SolvedCellState[][];
}

function isGenerator(t: GridNodeType): boolean {
  return t === 'windmill' || t === 'waterwheel' || t === 'handcrank';
}

function isConductor(t: GridNodeType): boolean {
  return t === 'axle' || t === 'gearbox' || t === 'clutch' || t === 'junction';
}

function isConsumer(t: GridNodeType): boolean {
  return (
    t === 'millstone' ||
    t === 'saw' ||
    t === 'bellows' ||
    t === 'pulley' ||
    t === 'screwpump' ||
    t === 'planter'
  );
}

/**
 * Mirrors com.betterthanwolves.mechanical.PowerNetwork graph solver:
 * - Calculates source RPM, Torque, Power, Efficiency, MaxLoad
 * - Propagates through Axles, Gearboxes, Clutches, Junctions
 * - Respects Redstone disengagement on Clutch / Gearbox
 * - Resets axle span distance at Gearbox / Junction, enforces config.maxAxleDistance
 * - Detects feedback cycles via visited graph edges without duplicating power
 * - Flags overload when network load exceeds generator maxLoad
 */
export function solveMechanicalNetwork(
  grid: GridCell[][],
  config: PluginConfigState,
  weather: 'clear' | 'rain' | 'storm',
  handCrankActive: boolean
): NetworkSummary {
  const solved: SolvedCellState[][] = Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => ({
      powered: false,
      rpm: 0,
      torque: 0,
      power: 0,
      maxLoad: 0,
      currentLoad: 0,
      efficiency: 0,
      distanceFromSource: 0,
      overloaded: false,
      loopDetected: false,
      stalled: false,
      statusText: 'Idle',
    }))
  );

  const visitedGlobal = new Set<string>();
  let totalGeneratedPower = 0;
  let totalLoad = 0;
  let activeMachines = 0;
  let stalledMachines = 0;
  let loopCount = 0;
  let overloadedNetworks = 0;

  const keyOf = (r: number, c: number) => `${r},${c}`;
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  // Discover connected mechanical sub-networks (respecting Redstone-open Clutch/Gearbox breaks)
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const start = grid[r][c];
      if (start.type === 'empty' || visitedGlobal.has(keyOf(r, c))) continue;
      if ((start.type === 'clutch' || start.type === 'gearbox') && start.redstonePowered) {
        visitedGlobal.add(keyOf(r, c));
        solved[r][c].statusText = 'Redstone Halted';
        continue;
      }

      const componentCells: GridCell[] = [];
      const queue: { r: number; c: number; parent: string | null; axleSpan: number }[] = [
        { r, c, parent: null, axleSpan: 0 },
      ];
      const visitedLocal = new Set<string>([keyOf(r, c)]);
      const spanMap = new Map<string, number>([[keyOf(r, c), 0]]);
      let hasCycle = false;

      while (queue.length > 0) {
        const cur = queue.shift()!;
        const cell = grid[cur.r][cur.c];
        componentCells.push(cell);
        visitedGlobal.add(keyOf(cur.r, cur.c));

        // Consumers receive power but do not transmit power through themselves
        if (isConsumer(cell.type)) continue;

        for (const [dr, dc] of dirs) {
          const nr = cur.r + dr;
          const nc = cur.c + dc;
          if (nr < 0 || nr >= GRID_ROWS || nc < 0 || nc >= GRID_COLS) continue;
          const neighbor = grid[nr][nc];
          if (neighbor.type === 'empty') continue;
          if ((neighbor.type === 'clutch' || neighbor.type === 'gearbox') && neighbor.redstonePowered) {
            solved[nr][nc].statusText = 'Redstone Halted';
            continue;
          }

          const nKey = keyOf(nr, nc);
          if (nKey === cur.parent) continue;

          if (visitedLocal.has(nKey)) {
            if (isConductor(neighbor.type) || isGenerator(neighbor.type)) {
              hasCycle = true;
            }
            continue;
          }

          const nextSpan =
            neighbor.type === 'gearbox' || neighbor.type === 'junction'
              ? 0
              : neighbor.type === 'axle'
                ? cur.axleSpan + 1
                : cur.axleSpan;

          if (nextSpan > config.maxAxleDistance) {
            solved[nr][nc].stalled = true;
            solved[nr][nc].statusText = 'Span Limit';
            continue;
          }

          visitedLocal.add(nKey);
          spanMap.set(nKey, nextSpan);
          queue.push({ r: nr, c: nc, parent: keyOf(cur.r, cur.c), axleSpan: nextSpan });
        }
      }

      // Compute total source output in this network (strictly capped; no cycle multiplication!)
      let netPower = 0;
      let netMaxLoad = 0;
      let maxRpm = 0;
      let totalTorque = 0;
      let avgEfficiency = 0;
      let sourceCount = 0;

      for (const cell of componentCells) {
        if (cell.type === 'windmill') {
          const sailFactor = Math.min(cell.sails, config.windMillSailsMax) / Math.max(1, config.windMillSailsMax);
          const weatherMult = weather === 'storm' ? 1.35 : weather === 'rain' ? 1.1 : 1.0;
          const obstructionMult = cell.obstructed ? 0.35 : 1.0;
          const eff = Math.min(1, sailFactor * obstructionMult);
          const rpm = Math.round(48 * sailFactor * weatherMult * obstructionMult);
          const torque = Math.round((config.windMillMaxPower / 4.8) * sailFactor * obstructionMult);
          const power = Math.min(Math.round(config.windMillMaxPower * weatherMult), Math.round((rpm * torque) / 10));
          const maxLoad = Math.round(power * 1.15);

          netPower += power;
          netMaxLoad += maxLoad;
          maxRpm = Math.max(maxRpm, rpm);
          totalTorque += torque;
          avgEfficiency += eff;
          sourceCount++;
        } else if (cell.type === 'waterwheel') {
          const flowFactor = Math.max(1, Math.min(5, cell.waterFlow)) / 5;
          const rpm = Math.round(32 * flowFactor);
          const torque = Math.round((config.waterWheelMaxPower / 3.2) * flowFactor);
          const power = Math.round((rpm * torque) / 10);
          const maxLoad = Math.round(power * 1.2);

          netPower += power;
          netMaxLoad += maxLoad;
          maxRpm = Math.max(maxRpm, rpm);
          totalTorque += torque;
          avgEfficiency += flowFactor;
          sourceCount++;
        } else if (cell.type === 'handcrank') {
          if (handCrankActive) {
            const rpm = 22;
            const torque = Math.round((config.handCrankPower * 10) / rpm);
            netPower += config.handCrankPower;
            netMaxLoad += Math.round(config.handCrankPower * 1.2);
            maxRpm = Math.max(maxRpm, rpm);
            totalTorque += torque;
            avgEfficiency += 0.85;
            sourceCount++;
          }
        }
      }

      // Compute load of transmission + machines
      let netLoad = 0;
      for (const cell of componentCells) {
        if (!isGenerator(cell.type)) {
          netLoad += NODE_REQUIREMENTS[cell.type].power;
        }
      }

      // Cycle guard penalty: prevents infinite energy, applies 15% friction drag & flags loop
      if (hasCycle && netPower > 0) {
        loopCount++;
        netPower = Math.round(netPower * 0.85);
      }

      const overloaded = sourceCount > 0 && netLoad > netMaxLoad;
      if (overloaded) {
        overloadedNetworks++;
      }

      const effFinal = sourceCount > 0 ? Math.round((avgEfficiency / sourceCount) * 100) : 0;
      totalGeneratedPower += netPower;
      totalLoad += netLoad;

      for (const cell of componentCells) {
        const req = NODE_REQUIREMENTS[cell.type];
        const dist = spanMap.get(keyOf(cell.row, cell.col)) ?? 0;
        const canRun =
          !overloaded &&
          netPower > 0 &&
          netPower >= netLoad &&
          maxRpm >= req.rpm;

        const state: SolvedCellState = {
          powered: isGenerator(cell.type) ? netPower > 0 : canRun,
          rpm: overloaded ? 0 : maxRpm,
          torque: overloaded ? 0 : totalTorque,
          power: netPower,
          maxLoad: netMaxLoad,
          currentLoad: netLoad,
          efficiency: effFinal,
          distanceFromSource: dist,
          overloaded,
          loopDetected: hasCycle,
          stalled: isConsumer(cell.type) && !canRun,
          statusText: overloaded
            ? 'Overloaded'
            : hasCycle
              ? 'Loop Guarded'
              : isGenerator(cell.type)
                ? netPower > 0
                  ? 'Generating'
                  : 'Stopped'
                : isConsumer(cell.type)
                  ? canRun
                    ? 'Running'
                    : maxRpm < req.rpm && netPower > 0
                      ? 'Low RPM'
                      : 'Underpowered'
                  : netPower > 0
                    ? 'Transmitting'
                    : 'Idle',
        };

        solved[cell.row][cell.col] = state;

        if (isConsumer(cell.type)) {
          if (canRun) activeMachines++;
          else stalledMachines++;
        }
      }
    }
  }

  return {
    totalGeneratedPower,
    totalLoad,
    activeMachines,
    stalledMachines,
    loopCount,
    overloadedNetworks,
    solved,
  };
}
