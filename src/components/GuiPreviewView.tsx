import React, { useState } from 'react';
import { Monitor, Smartphone, Terminal } from 'lucide-react';
import { Locale } from '../types/plugin';

interface GuiPreviewViewProps {
  locale: Locale;
}

type GuiScreen = 'menu' | 'age' | 'machines' | 'recipes' | 'quests' | 'stats';

interface SlotButton {
  slot: number;
  icon: string;
  titleVi: string;
  titleEn: string;
  loreVi: string[];
  loreEn: string[];
  target?: GuiScreen;
}

const SCREEN_SLOTS: Record<GuiScreen, SlotButton[]> = {
  menu: [
    {
      slot: 10,
      icon: 'AGE',
      titleVi: 'Tiến Trình 5 Age',
      titleEn: '5-Age Progression',
      loreVi: ['Age hiện tại: Age 3 (Mechanical)', 'Tech XP: 1,420 · Bảo toàn 100% khi chết', 'Bấm để mở /btw age'],
      loreEn: ['Current Age: Age 3 (Mechanical)', 'Tech XP: 1,420 · 100% kept on death', 'Tap to open /btw age'],
      target: 'age',
    },
    {
      slot: 12,
      icon: 'MCH',
      titleVi: 'Máy Móc & Năng Lượng',
      titleEn: 'Machines & Power',
      loreVi: ['20 máy công nghiệp & cơ học', 'Đang vận hành: 8 máy (140 MP)', 'Bấm để mở /btw machines'],
      loreEn: ['20 industrial & mechanical machines', 'Active: 8 machines (140 MP)', 'Tap to open /btw machines'],
      target: 'machines',
    },
    {
      slot: 14,
      icon: 'RCP',
      titleVi: 'Công Thức Đa Công Đoạn',
      titleEn: 'Multi-Stage Recipes',
      loreVi: ['Crafting Stump, Mill, Saw, Kiln, Crucible', 'Chuỗi Hemp -> Fiber -> Rope -> Sail', 'Bấm để mở /btw recipes'],
      loreEn: ['Crafting Stump, Mill, Saw, Kiln, Crucible', 'Hemp -> Fiber -> Rope -> Sail chain', 'Tap to open /btw recipes'],
      target: 'recipes',
    },
    {
      slot: 16,
      icon: 'QST',
      titleVi: 'Nhiệm Vụ Vĩnh Viễn',
      titleEn: 'Persistent Quests',
      loreVi: ['Hoàn thành: 6 / 12 nhiệm vụ', 'Lưu tự động SQLite / MySQL', 'Bấm để mở /btw quests'],
      loreEn: ['Completed: 6 / 12 quests', 'Auto-saved to SQLite / MySQL', 'Tap to open /btw quests'],
      target: 'quests',
    },
    {
      slot: 20,
      icon: 'STT',
      titleVi: 'Thống Kê Sản Xuất',
      titleEn: 'Production Stats',
      loreVi: ['Bột mì đã xay: 128 · Sợi Hemp: 96', 'Thép Công Nghiệp: 16', 'Bấm để mở /btw stats'],
      loreEn: ['Milled Flour: 128 · Hemp Fiber: 96', 'Industrial Steel: 16', 'Tap to open /btw stats'],
      target: 'stats',
    },
    {
      slot: 24,
      icon: 'OK',
      titleVi: 'Xác Nhận / Quay Lại (1-Chạm)',
      titleEn: 'Confirm / Back (1-Tap)',
      loreVi: ['Nút xác nhận cỡ lớn thân thiện Bedrock', 'Không cần Shift-Click hay phím số'],
      loreEn: ['Large touch-safe confirm button for Bedrock', 'No Shift-Click or hotbar swaps required'],
      target: 'menu',
    },
  ],
  age: [
    {
      slot: 10,
      icon: 'A1',
      titleVi: 'Age 1: Primitive [Đã Mở]',
      titleEn: 'Age 1: Primitive [Unlocked]',
      loreVi: ['Crafting Stump · Công cụ đá thô', 'Trạng thái: Hoàn tất'],
      loreEn: ['Crafting Stump · Primitive Stone Tools', 'Status: Completed'],
    },
    {
      slot: 11,
      icon: 'A2',
      titleVi: 'Age 2: Stone [Đã Mở]',
      titleEn: 'Age 2: Stone [Unlocked]',
      loreVi: ['Mill Stone · Hand Crank · Hemp Farming', 'Trạng thái: Hoàn tất'],
      loreEn: ['Mill Stone · Hand Crank · Hemp Farming', 'Status: Completed'],
    },
    {
      slot: 12,
      icon: 'A3',
      titleVi: 'Age 3: Mechanical [Hiện Tại]',
      titleEn: 'Age 3: Mechanical [Current]',
      loreVi: ['Wind Mill · Water Wheel · Gearbox · Saw', 'Tiến độ mở Age 4: 75%'],
      loreEn: ['Wind Mill · Water Wheel · Gearbox · Saw', 'Age 4 Unlock Progress: 75%'],
    },
    {
      slot: 13,
      icon: 'A4',
      titleVi: 'Age 4: Industrial [Khóa]',
      titleEn: 'Age 4: Industrial [Locked]',
      loreVi: ['Yêu cầu: Mạng cơ khí >= 100 MP', 'Mở khóa Kiln, Hibachi, Cauldron, Crucible'],
      loreEn: ['Requires: Mechanical Network >= 100 MP', 'Unlocks Kiln, Hibachi, Cauldron, Crucible'],
    },
    {
      slot: 14,
      icon: 'A5',
      titleVi: 'Age 5: Advanced [Khóa]',
      titleEn: 'Age 5: Advanced [Locked]',
      loreVi: ['Yêu cầu: 32 Thỏi Thép Công Nghiệp', 'Mở khóa Soulforge & tự động hóa toàn diện'],
      loreEn: ['Requires: 32 Industrial Steel Ingots', 'Unlocks Soulforge & full automation'],
    },
    {
      slot: 22,
      icon: 'BACK',
      titleVi: 'Quay về Menu Chính',
      titleEn: 'Return to Main Menu',
      loreVi: ['Chạm 1 lần để quay lại /btw menu'],
      loreEn: ['Single tap to return to /btw menu'],
      target: 'menu',
    },
  ],
  machines: [
    {
      slot: 10,
      icon: 'WM',
      titleVi: 'Wind Mill · 140 MP / 42 RPM',
      titleEn: 'Wind Mill · 140 MP / 42 RPM',
      loreVi: ['6/8 Cánh buồm · Không vật cản', 'Fallback Bedrock: Oak Wood Hub'],
      loreEn: ['6/8 Sails · Clear Airflow', 'Bedrock Fallback: Oak Wood Hub'],
    },
    {
      slot: 12,
      icon: 'MS',
      titleVi: 'Mill Stone · Đang chạy',
      titleEn: 'Mill Stone · Running',
      loreVi: ['Tiêu thụ: 20 MP · Đang nghiền Hemp', 'Tiến độ: 65%'],
      loreEn: ['Draw: 20 MP · Milling Hemp Stalks', 'Progress: 65%'],
    },
    {
      slot: 14,
      icon: 'SW',
      titleVi: 'Mechanical Saw · Đang chạy',
      titleEn: 'Mechanical Saw · Running',
      loreVi: ['Tiêu thụ: 35 MP · 42 RPM', 'Tự động xẻ gỗ thành Ván & Bánh Răng'],
      loreEn: ['Draw: 35 MP · 42 RPM', 'Auto-saws logs into Planks & Gears'],
    },
    {
      slot: 16,
      icon: 'CL',
      titleVi: 'Mechanical Clutch · Đang đóng',
      titleEn: 'Mechanical Clutch · Engaged',
      loreVi: ['Tín hiệu Redstone: TẮT', 'Chạm để ngắt nhánh an toàn'],
      loreEn: ['Redstone Signal: OFF', 'Tap to isolate downstream branch'],
    },
    {
      slot: 22,
      icon: 'BACK',
      titleVi: 'Quay về Menu Chính',
      titleEn: 'Return to Main Menu',
      loreVi: ['Chạm 1 lần để quay lại /btw menu'],
      loreEn: ['Single tap to return to /btw menu'],
      target: 'menu',
    },
  ],
  recipes: [
    {
      slot: 10,
      icon: 'HMP',
      titleVi: 'Hemp Stalk -> Hemp Fiber',
      titleEn: 'Hemp Stalk -> Hemp Fiber',
      loreVi: ['Trạm: Mill Stone (20 MP · 5s)', 'Phụ phẩm: Hemp Seeds (35%)'],
      loreEn: ['Station: Mill Stone (20 MP · 5s)', 'Byproduct: Hemp Seeds (35%)'],
    },
    {
      slot: 12,
      icon: 'SAIL',
      titleVi: 'Hemp Cloth -> Windmill Sail',
      titleEn: 'Hemp Cloth -> Windmill Sail',
      loreVi: ['Trạm: Crafting Stump (Age 3)', 'Dùng nâng công suất Wind Mill'],
      loreEn: ['Station: Crafting Stump (Age 3)', 'Increases Wind Mill output'],
    },
    {
      slot: 14,
      icon: 'STL',
      titleVi: 'Iron + Coal Dust -> Industrial Steel',
      titleEn: 'Iron + Coal Dust -> Industrial Steel',
      loreVi: ['Trạm: Crucible + Stoked Hibachi', 'Yêu cầu Bellows thổi khí'],
      loreEn: ['Station: Crucible + Stoked Hibachi', 'Requires mechanical Bellows'],
    },
    {
      slot: 22,
      icon: 'BACK',
      titleVi: 'Quay về Menu Chính',
      titleEn: 'Return to Main Menu',
      loreVi: ['Chạm 1 lần để quay lại /btw menu'],
      loreEn: ['Single tap to return to /btw menu'],
      target: 'menu',
    },
  ],
  quests: [
    {
      slot: 11,
      icon: 'Q1',
      titleVi: 'Canh tác 24 thân Hemp [24/24]',
      titleEn: 'Harvest 24 Hemp Stalks [24/24]',
      loreVi: ['Trạng thái: Đã hoàn thành', 'Đã trao +140 Tech XP & 4 Gears'],
      loreEn: ['Status: Completed', 'Granted +140 Tech XP & 4 Gears'],
    },
    {
      slot: 13,
      icon: 'Q2',
      titleVi: 'Xẻ 64 Gỗ bằng Mechanical Saw [48/64]',
      titleEn: 'Saw 64 Logs with Mechanical Saw [48/64]',
      loreVi: ['Trạng thái: Đang thực hiện (75%)', 'Phần thưởng: Mở khóa Age 4'],
      loreEn: ['Status: In Progress (75%)', 'Reward: Unlocks Age 4'],
    },
    {
      slot: 22,
      icon: 'BACK',
      titleVi: 'Quay về Menu Chính',
      titleEn: 'Return to Main Menu',
      loreVi: ['Chạm 1 lần để quay lại /btw menu'],
      loreEn: ['Single tap to return to /btw menu'],
      target: 'menu',
    },
  ],
  stats: [
    {
      slot: 11,
      icon: 'XP',
      titleVi: 'Hồ Sơ Kỹ Sư · Age 3',
      titleEn: 'Engineer Profile · Age 3',
      loreVi: ['Tech XP: 1,420 · Số lần hồi sinh: 4', 'Tiến trình bị mất khi chết: 0%'],
      loreEn: ['Tech XP: 1,420 · Respawns: 4', 'Progression lost on death: 0%'],
    },
    {
      slot: 15,
      icon: 'PRD',
      titleVi: 'Sản Lượng Nhà Máy',
      titleEn: 'Factory Output',
      loreVi: ['Bột mì: 128 · Sợi Hemp: 96 · Ván cưa: 240', 'Lưu trữ: SQLite WAL (Auto-save 5m)'],
      loreEn: ['Flour: 128 · Hemp Fiber: 96 · Lumber: 240', 'Storage: SQLite WAL (5m auto-save)'],
    },
    {
      slot: 22,
      icon: 'BACK',
      titleVi: 'Quay về Menu Chính',
      titleEn: 'Return to Main Menu',
      loreVi: ['Chạm 1 lần để quay lại /btw menu'],
      loreEn: ['Single tap to return to /btw menu'],
      target: 'menu',
    },
  ],
};

export const GuiPreviewView: React.FC<GuiPreviewViewProps> = ({ locale }) => {
  const isVi = locale === 'vi';
  const [clientMode, setClientMode] = useState<'java' | 'bedrock'>('java');
  const [screen, setScreen] = useState<GuiScreen>('menu');
  const [hoveredSlot, setHoveredSlot] = useState<SlotButton | null>(SCREEN_SLOTS.menu[0]);

  const activeSlots = SCREEN_SLOTS[screen];
  const slotMap = new Map(activeSlots.map((s) => [s.slot, s]));

  const handleSlotClick = (btn: SlotButton) => {
    setHoveredSlot(btn);
    if (btn.target) {
      setScreen(btn.target);
      setHoveredSlot(SCREEN_SLOTS[btn.target][0]);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isVi ? 'Mô Phỏng Giao Diện In-Game (Java & Bedrock)' : 'In-Game Inventory GUI Preview (Java & Bedrock)'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isVi
              ? 'Kiểm thử trực quan giao diện /btw menu tương thích Geyser/Floodgate: không dùng phím tắt độc quyền Java, có nút xác nhận 1-chạm rõ ràng.'
              : 'Interactive preview of /btw menu across Java Chest UI and Geyser/Floodgate Bedrock single-tap mobile layout.'}
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
          <button
            onClick={() => setClientMode('java')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              clientMode === 'java' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            Java Edition GUI
          </button>
          <button
            onClick={() => setClientMode('bedrock')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              clientMode === 'bedrock' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Bedrock Touch (Geyser)
          </button>
        </div>
      </div>

      {/* Command route selector */}
      <div className="flex flex-wrap items-center gap-2">
        {(['menu', 'age', 'machines', 'recipes', 'quests', 'stats'] as GuiScreen[]).map((cmd) => (
          <button
            key={cmd}
            onClick={() => {
              setScreen(cmd);
              setHoveredSlot(SCREEN_SLOTS[cmd][0]);
            }}
            className={`px-3 py-1.5 font-mono text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              screen === cmd
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            /btw {cmd}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Rendered Minecraft GUI */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          {clientMode === 'java' ? (
            <div className="bg-[#C6C6C6] border-2 border-[#373737] rounded-lg p-4 shadow-inner">
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-xs font-bold text-[#3F3F3F]">
                  BetterThanWolves — /btw {screen}
                </span>
                <span className="font-mono text-[11px] text-[#555555]">27-Slot Chest GUI</span>
              </div>

              <div className="grid grid-cols-9 gap-1.5">
                {Array.from({ length: 27 }, (_, idx) => {
                  const btn = slotMap.get(idx);
                  return (
                    <button
                      key={idx}
                      disabled={!btn}
                      onMouseEnter={() => btn && setHoveredSlot(btn)}
                      onClick={() => btn && handleSlotClick(btn)}
                      className={`aspect-square rounded border flex items-center justify-center font-mono text-[11px] font-bold transition-colors ${
                        btn
                          ? 'bg-[#8B8B8B] hover:bg-[#A68B5B] text-amber-100 border-[#373737] cursor-pointer shadow-inner'
                          : 'bg-[#8B8B8B]/70 border-[#5A5A5A] text-transparent cursor-default'
                      }`}
                    >
                      {btn ? btn.icon : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Bedrock Edition Touch-Friendly Form Layout */
            <div className="bg-[#1F242D] border border-slate-700 rounded-xl p-5 text-slate-100 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                <span className="text-sm font-bold text-amber-300">
                  BetterThanWolves [Bedrock Touch] — /btw {screen}
                </span>
                <span className="text-xs text-slate-400 font-mono">Floodgate UI</span>
              </div>
              <div className="space-y-2">
                {activeSlots.map((btn) => (
                  <button
                    key={btn.slot}
                    onClick={() => handleSlotClick(btn)}
                    className="w-full min-h-[52px] px-4 py-3 bg-[#2B3240] hover:bg-[#374151] border border-slate-600 rounded-lg text-left flex items-center justify-between gap-4 transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {isVi ? btn.titleVi : btn.titleEn}
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5">
                        {(isVi ? btn.loreVi : btn.loreEn)[0]}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-amber-300 shrink-0">
                      {btn.icon}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tooltip Inspector */}
          {hoveredSlot && (
            <div className="mt-4 bg-[#11071B] border border-[#3B1768] rounded-lg p-4 text-xs font-mono space-y-1">
              <p className="text-amber-300 font-semibold">
                {isVi ? hoveredSlot.titleVi : hoveredSlot.titleEn}
              </p>
              {(isVi ? hoveredSlot.loreVi : hoveredSlot.loreEn).map((line, i) => (
                <p key={i} className="text-slate-300">
                  {line}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Full Commands & Permissions Reference */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-amber-700" />
            <h2 className="text-base font-bold text-slate-900">
              {isVi ? 'Hệ Thống Lệnh & Phân Quyền' : 'Commands & Permission Matrix'}
            </h2>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {isVi ? 'Lệnh Người Chơi (btw.use)' : 'Player Commands (btw.use)'}
            </p>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg text-xs font-mono">
              {[
                ['/btw menu', isVi ? 'Mở GUI tổng hợp' : 'Open main GUI'],
                ['/btw guide', isVi ? 'Hướng dẫn lộ trình cơ khí' : 'Progression guide'],
                ['/btw age', isVi ? 'Xem Age & điều kiện mở' : 'View Age & unlock gates'],
                ['/btw machines', isVi ? 'Danh sách 20 máy & công suất' : '20 machines & specs'],
                ['/btw recipes', isVi ? 'Tra cứu công thức máy' : 'Browse machine recipes'],
                ['/btw quests', isVi ? 'Theo dõi nhiệm vụ vĩnh viễn' : 'View persistent quests'],
                ['/btw stats', isVi ? 'Thống kê sản xuất cá nhân' : 'Personal production stats'],
              ].map(([cmd, desc]) => (
                <div key={cmd} className="px-3.5 py-2 flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{cmd}</span>
                  <span className="font-sans text-slate-600 text-right">{desc}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {isVi ? 'Lệnh Quản Trị (btw.admin)' : 'Admin Commands (btw.admin)'}
            </p>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg text-xs font-mono">
              {[
                ['/btw admin give <p> <item>', isVi ? 'Cấp máy hoặc vật phẩm' : 'Give custom item/machine'],
                ['/btw admin unlock <p> <age>', isVi ? 'Mở khóa Age 1-5' : 'Unlock Age 1-5'],
                ['/btw admin reset <p>', isVi ? 'Đặt lại tiến trình' : 'Reset player profile'],
                ['/btw admin reload', isVi ? 'Tải lại config & ngôn ngữ' : 'Hot-reload configs'],
                ['/btw admin machine', isVi ? 'Kiểm tra số máy hoạt động' : 'Inspect active machines'],
                ['/btw admin debug', isVi ? 'Báo cáo Profiler vi giây' : 'Microsecond profiler'],
                ['/btw admin backup', isVi ? 'Sao lưu SQLite tức thì' : 'Instant SQLite backup'],
              ].map(([cmd, desc]) => (
                <div key={cmd} className="px-3.5 py-2 flex items-center justify-between gap-2">
                  <span className="font-semibold text-amber-800">{cmd}</span>
                  <span className="font-sans text-slate-600 text-right">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
