import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CloudRain,
  CloudLightning,
  Cog,
  Droplets,
  Eraser,
  Hand,
  Power,
  RotateCw,
  Sun,
  Wind,
} from 'lucide-react';
import { GridCell, GridNodeType, Locale, PluginConfigState } from '../types/plugin';
import {
  createEmptyGrid,
  FACTORY_PRESETS,
  NODE_REQUIREMENTS,
  solveMechanicalNetwork,
} from '../utils/powerEngine';

interface MechanicalSimulatorViewProps {
  locale: Locale;
  config: PluginConfigState;
}

const PALETTE: { type: GridNodeType; group: 'source' | 'wire' | 'machine' | 'tool'; short: string }[] = [
  { type: 'windmill', group: 'source', short: 'WM' },
  { type: 'waterwheel', group: 'source', short: 'WW' },
  { type: 'handcrank', group: 'source', short: 'HC' },
  { type: 'axle', group: 'wire', short: 'AX' },
  { type: 'gearbox', group: 'wire', short: 'GB' },
  { type: 'clutch', group: 'wire', short: 'CL' },
  { type: 'junction', group: 'wire', short: 'JN' },
  { type: 'millstone', group: 'machine', short: 'MS' },
  { type: 'saw', group: 'machine', short: 'SW' },
  { type: 'bellows', group: 'machine', short: 'BL' },
  { type: 'pulley', group: 'machine', short: 'PL' },
  { type: 'screwpump', group: 'machine', short: 'SP' },
  { type: 'planter', group: 'machine', short: 'PT' },
  { type: 'empty', group: 'tool', short: 'DEL' },
];

export const MechanicalSimulatorView: React.FC<MechanicalSimulatorViewProps> = ({
  locale,
  config,
}) => {
  const isVi = locale === 'vi';
  const [grid, setGrid] = useState<GridCell[][]>(() => FACTORY_PRESETS[0].build());
  const [activeTool, setActiveTool] = useState<GridNodeType>('axle');
  const [selectedCoord, setSelectedCoord] = useState<{ row: number; col: number }>({ row: 3, col: 1 });
  const [weather, setWeather] = useState<'clear' | 'rain' | 'storm'>('clear');
  const [handCrankActive, setHandCrankActive] = useState<boolean>(true);

  const summary = useMemo(
    () => solveMechanicalNetwork(grid, config, weather, handCrankActive),
    [grid, config, weather, handCrankActive]
  );

  const selectedCell = grid[selectedCoord.row][selectedCoord.col];
  const selectedSolved = summary.solved[selectedCoord.row][selectedCoord.col];

  const handleCellClick = (row: number, col: number) => {
    setSelectedCoord({ row, col });
    setGrid((prev) => {
      const next = prev.map((r) => r.map((c) => ({ ...c })));
      const target = next[row][col];
      if (target.type === activeTool && (target.type === 'clutch' || target.type === 'gearbox')) {
        target.redstonePowered = !target.redstonePowered;
      } else {
        target.type = activeTool;
        target.redstonePowered = false;
      }
      return next;
    });
  };

  const updateSelectedCell = (patch: Partial<GridCell>) => {
    setGrid((prev) => {
      const next = prev.map((r) => r.map((c) => ({ ...c })));
      next[selectedCoord.row][selectedCoord.col] = {
        ...next[selectedCoord.row][selectedCoord.col],
        ...patch,
      };
      return next;
    });
  };

  const loadPreset = (presetId: string) => {
    const found = FACTORY_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    const built = found.build();
    setGrid(built);
    setSelectedCoord({ row: 3, col: 1 });
  };

  const getCellVisualClass = (cell: GridCell, row: number, col: number) => {
    const st = summary.solved[row][col];
    const isSel = selectedCoord.row === row && selectedCoord.col === col;
    const ring = isSel ? 'ring-2 ring-slate-900 ring-offset-1' : '';

    if (cell.type === 'empty') {
      return `bg-white/80 border-slate-200 text-slate-300 hover:bg-slate-100 ${ring}`;
    }
    if ((cell.type === 'clutch' || cell.type === 'gearbox') && cell.redstonePowered) {
      return `bg-rose-50 border-rose-300 text-rose-800 ${ring}`;
    }
    if (st.overloaded) {
      return `bg-red-100 border-red-400 text-red-900 ${ring}`;
    }
    if (st.loopDetected && st.powered) {
      return `bg-amber-100 border-amber-500 text-amber-950 ${ring}`;
    }
    if (cell.type === 'windmill' || cell.type === 'waterwheel' || cell.type === 'handcrank') {
      return st.powered
        ? `bg-amber-700 border-amber-800 text-white ${ring}`
        : `bg-slate-200 border-slate-300 text-slate-700 ${ring}`;
    }
    if (st.powered) {
      return cell.type === 'axle' || cell.type === 'gearbox' || cell.type === 'clutch' || cell.type === 'junction'
        ? `bg-emerald-50 border-emerald-400 text-emerald-900 ${ring}`
        : `bg-emerald-700 border-emerald-800 text-white ${ring}`;
    }
    return `bg-slate-100 border-slate-300 text-slate-700 ${ring}`;
  };

  return (
    <div className="space-y-6">
      {/* Header & Presets */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {isVi ? 'Mô Phỏng Mạng Năng Lượng Cơ Học' : 'Mechanical Power Network Simulator'}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {isVi
                ? 'Chạy đúng công thức đồ thị của PowerNetwork.java: tính RPM, Torque, Power, MaxLoad, giới hạn trục Axle, ngắt Redstone Clutch và chống vòng lặp vô hạn.'
                : 'Runs the exact graph physics of PowerNetwork.java: RPM, Torque, Power, MaxLoad, Axle span limits, Redstone Clutch breaks, and DFS Cycle Guard.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'clear', labelVi: 'Nắng', labelEn: 'Clear', Icon: Sun },
                  { id: 'rain', labelVi: 'Mưa (+10%)', labelEn: 'Rain (+10%)', Icon: CloudRain },
                  { id: 'storm', labelVi: 'Bão (+35%)', labelEn: 'Storm (+35%)', Icon: CloudLightning },
                ] as const
              ).map(({ id, labelVi, labelEn, Icon }) => (
                <button
                  key={id}
                  onClick={() => setWeather(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    weather === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {isVi ? labelVi : labelEn}
                </button>
              ))}
            </div>

            <button
              onClick={() => setHandCrankActive((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                handCrankActive
                  ? 'bg-amber-700 text-white border-amber-800'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              {isVi
                ? handCrankActive
                  ? 'Đang quay Hand Crank'
                  : 'Dừng Hand Crank'
                : handCrankActive
                  ? 'Hand Crank Active'
                  : 'Hand Crank Idle'}
            </button>
          </div>
        </div>

        {/* Preset bar */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
          <span className="text-xs font-semibold text-slate-500 mr-1">
            {isVi ? 'Bản vẽ mẫu:' : 'Factory Blueprints:'}
          </span>
          {FACTORY_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => loadPreset(preset.id)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isVi ? preset.nameVi : preset.nameEn}
            </button>
          ))}
          <button
            onClick={() => setGrid(createEmptyGrid())}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5" />
            {isVi ? 'Xóa Lưới' : 'Clear Grid'}
          </button>
        </div>
      </div>

      {/* Live Network Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">{isVi ? 'Tổng Công Suất Phát' : 'Generated Power'}</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
            {summary.totalGeneratedPower} <span className="text-xs font-normal text-slate-500">MP</span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">{isVi ? 'Tổng Tải Tiêu Thụ' : 'Total Network Load'}</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
            {summary.totalLoad} <span className="text-xs font-normal text-slate-500">MP</span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">{isVi ? 'Máy Đang Chạy / Dừng' : 'Running / Stalled'}</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-700">
            {summary.activeMachines}{' '}
            <span className="text-slate-400 font-normal">/</span>{' '}
            <span className={summary.stalledMachines > 0 ? 'text-amber-700' : 'text-slate-500'}>
              {summary.stalledMachines}
            </span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">{isVi ? 'Bảo Vệ Vòng Lặp' : 'Cycle Guard'}</p>
          <p className={`mt-1 text-sm font-bold ${summary.loopCount > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
            {summary.loopCount > 0
              ? isVi
                ? `Đã chặn ${summary.loopCount} vòng lặp (-15%)`
                : `${summary.loopCount} Loop Guarded (-15%)`
              : isVi
                ? 'Hợp lệ (Không vòng kín)'
                : 'Clean Topology'}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">{isVi ? 'Trạng Thái Quá Tải' : 'Overload Guard'}</p>
          <p className={`mt-1 text-sm font-bold ${summary.overloadedNetworks > 0 ? 'text-red-700' : 'text-emerald-700'}`}>
            {summary.overloadedNetworks > 0
              ? isVi
                ? 'CẢNH BÁO: Quá Tải MaxLoad'
                : 'ALERT: MaxLoad Exceeded'
              : isVi
                ? 'Ổn định trong ngưỡng'
                : 'Nominal Load'}
          </p>
        </div>
      </div>

      {/* Main Workbench: Palette + Grid + Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Component Palette */}
        <div className="xl:col-span-3 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">
            {isVi ? 'Linh Kiện Lắp Đặt' : 'Component Palette'}
          </h2>
          <p className="text-xs text-slate-500">
            {isVi
              ? 'Chọn linh kiện rồi bấm vào ô trên lưới. Bấm lại vào Clutch/Gearbox để bật/tắt Redstone.'
              : 'Select a component then click any grid tile. Click an existing Clutch/Gearbox again to toggle Redstone.'}
          </p>

          <div className="grid grid-cols-2 xl:grid-cols-1 gap-1.5">
            {PALETTE.map((item) => {
              const req = NODE_REQUIREMENTS[item.type];
              const active = activeTool === item.type;
              return (
                <button
                  key={item.type}
                  onClick={() => setActiveTool(item.type)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{isVi ? req.labelVi : req.labelEn}</span>
                  <span className={`font-mono tabular-nums text-[11px] ml-2 shrink-0 ${active ? 'text-amber-300' : 'text-slate-400'}`}>
                    {item.type === 'windmill'
                      ? `+${config.windMillMaxPower}`
                      : item.type === 'waterwheel'
                        ? `+${config.waterWheelMaxPower}`
                        : item.type === 'handcrank'
                          ? `+${config.handCrankPower}`
                          : req.power > 0
                            ? `-${req.power} MP`
                            : item.short}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive 10x7 Mechanical Grid */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{isVi ? 'Bản vẽ lưới 10 x 7 khối (giới hạn Axle liên tiếp: ' + config.maxAxleDistance + ' khối)' : `10 x 7 Mechanical Grid (Max Axle span: ${config.maxAxleDistance} blocks)`}</span>
            <span className="font-mono tabular-nums">P = (RPM × Torque) / 10</span>
          </div>

          <div className="drafting-grid p-3 rounded-lg border border-slate-200 overflow-x-auto">
            <div className="grid grid-cols-10 gap-1.5 min-w-[520px]">
              {grid.map((rowArr, r) =>
                rowArr.map((cell, c) => {
                  const st = summary.solved[r][c];
                  const pal = PALETTE.find((p) => p.type === cell.type);
                  return (
                    <button
                      key={`${r}-${c}`}
                      onClick={() => handleCellClick(r, c)}
                      title={`${NODE_REQUIREMENTS[cell.type].labelEn} — ${st.statusText}`}
                      className={`h-12 rounded-md border flex flex-col items-center justify-center transition-colors cursor-pointer select-none ${getCellVisualClass(cell, r, c)}`}
                    >
                      {cell.type === 'empty' ? (
                        <span className="text-[10px]">·</span>
                      ) : (
                        <>
                          <span className="text-[11px] font-bold font-mono leading-none">
                            {pal?.short}
                          </span>
                          <span className="text-[9px] font-mono tabular-nums mt-0.5 opacity-90">
                            {cell.redstonePowered
                              ? 'OFF'
                              : st.overloaded
                                ? 'OVL'
                                : st.rpm > 0
                                  ? `${st.rpm}r`
                                  : '0r'}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
            <span>
              <strong className="text-amber-800">WM/WW/HC</strong> · {isVi ? 'Nguồn năng lượng' : 'Generators'}
            </span>
            <span>
              <strong className="text-emerald-800">AX/GB/CL/JN</strong> · {isVi ? 'Đang truyền động' : 'Powered Transmission'}
            </span>
            <span>
              <strong className="text-rose-700">OFF</strong> · {isVi ? 'Redstone ngắt khớp' : 'Redstone Halted'}
            </span>
            <span>
              <strong className="text-red-700">OVL</strong> · {isVi ? 'Quá tải MaxLoad' : 'Overloaded'}
            </span>
          </div>
        </div>

        {/* Selected Node Telemetry & Controls */}
        <div className="xl:col-span-3 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div>
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              {isVi ? 'Tọa độ khối' : 'Block Coordinate'} ({selectedCoord.col}, {selectedCoord.row})
            </p>
            <h2 className="text-base font-bold text-slate-900 mt-0.5">
              {isVi
                ? NODE_REQUIREMENTS[selectedCell.type].labelVi
                : NODE_REQUIREMENTS[selectedCell.type].labelEn}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs border-t border-slate-100 pt-4">
            <div className="flex justify-between">
              <span className="text-slate-500">{isVi ? 'Trạng thái' : 'Status'}</span>
              <span
                className={`font-semibold ${
                  selectedSolved.overloaded
                    ? 'text-red-700'
                    : selectedSolved.powered
                      ? 'text-emerald-700'
                      : 'text-slate-600'
                }`}
              >
                {selectedSolved.statusText}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">RPM</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">{selectedSolved.rpm} RPM</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Torque</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">{selectedSolved.torque} N·m</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{isVi ? 'Công suất mạng' : 'Network Power'}</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">{selectedSolved.power} MP</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{isVi ? 'Tải / MaxLoad' : 'Load / MaxLoad'}</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {selectedSolved.currentLoad} / {selectedSolved.maxLoad} MP
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{isVi ? 'Hiệu suất' : 'Efficiency'}</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">{selectedSolved.efficiency}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{isVi ? 'Khoảng cách Axle' : 'Axle Span'}</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {selectedSolved.distanceFromSource} / {config.maxAxleDistance}
              </span>
            </div>
          </div>

          {/* Context-specific node controls */}
          {selectedCell.type === 'windmill' && (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Wind className="w-3.5 h-3.5 text-amber-700" />
                  {isVi ? 'Số cánh buồm (Sail)' : 'Attached Sails'}
                </span>
                <span className="font-mono tabular-nums">{selectedCell.sails} / {config.windMillSailsMax}</span>
              </div>
              <input
                type="range"
                min={0}
                max={config.windMillSailsMax}
                value={selectedCell.sails}
                onChange={(e) => updateSelectedCell({ sails: Number(e.target.value) })}
                className="w-full accent-amber-700 cursor-pointer"
              />
              <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
                <span>{isVi ? 'Bị vật cản che gió (-65%)' : 'Obstructed airflow (-65%)'}</span>
                <input
                  type="checkbox"
                  checked={selectedCell.obstructed}
                  onChange={(e) => updateSelectedCell({ obstructed: e.target.checked })}
                  className="accent-amber-700"
                />
              </label>
            </div>
          )}

          {selectedCell.type === 'waterwheel' && (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-sky-700" />
                  {isVi ? 'Khối nước chảy tiếp xúc' : 'Flowing Water Blocks'}
                </span>
                <span className="font-mono tabular-nums">{selectedCell.waterFlow} / 5</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={selectedCell.waterFlow}
                onChange={(e) => updateSelectedCell({ waterFlow: Number(e.target.value) })}
                className="w-full accent-amber-700 cursor-pointer"
              />
            </div>
          )}

          {(selectedCell.type === 'clutch' || selectedCell.type === 'gearbox') && (
            <div className="border-t border-slate-100 pt-4">
              <button
                onClick={() => updateSelectedCell({ redstonePowered: !selectedCell.redstonePowered })}
                className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  selectedCell.redstonePowered
                    ? 'bg-rose-700 text-white border-rose-800'
                    : 'bg-slate-900 text-white border-slate-900'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {selectedCell.redstonePowered
                  ? isVi
                    ? 'Tắt Redstone (Đóng Khớp)'
                    : 'Clear Redstone (Engage)'
                  : isVi
                    ? 'Cấp Redstone (Ngắt Truyền Động)'
                    : 'Apply Redstone (Disengage)'}
              </button>
            </div>
          )}

          {selectedSolved.loopDetected && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>
                {isVi
                  ? 'Phát hiện vòng truyền động kín: Cycle Guard đang chặn nhân bản năng lượng vô hạn và áp dụng ma sát 15%.'
                  : 'Closed mechanical loop detected: Cycle Guard blocks infinite power multiplication and applies 15% drag.'}
              </span>
            </div>
          )}

          {selectedSolved.overloaded && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2">
              <RotateCw className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
              <span>
                {isVi
                  ? 'Tổng tải vượt quá MaxLoad! Hãy thêm nguồn Wind Mill/Water Wheel hoặc ngắt nhánh bằng Mechanical Clutch.'
                  : 'Network load exceeds MaxLoad! Add another generator or isolate a branch with a Mechanical Clutch.'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
