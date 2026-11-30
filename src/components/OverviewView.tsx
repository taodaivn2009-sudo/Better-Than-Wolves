import React from 'react';
import {
  ArrowRight,
  Check,
  Cog,
  Download,
  FileCode2,
  Layers,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { MACHINES, PHASE_REPORTS, TECH_AGES } from '../data/pluginData';
import { Locale, WorkspaceSection } from '../types/plugin';

interface OverviewViewProps {
  locale: Locale;
  totalSourceFiles: number;
  onNavigate: (section: WorkspaceSection) => void;
  onExportZip: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  locale,
  totalSourceFiles,
  onNavigate,
  onExportZip,
}) => {
  const isVi = locale === 'vi';

  return (
    <div className="space-y-10">
      {/* Hero architectural split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-7">
          <div className="space-y-5">
            <p className="text-xs font-medium text-slate-500">
              {isVi
                ? 'Paper 26.3 · Java 21 · SQLite & MySQL · Geyser / Floodgate Bedrock'
                : 'Paper 26.3 · Java 21 · SQLite & MySQL · Geyser / Floodgate Bedrock'}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              {isVi
                ? 'BetterThanWolves: Phiên Bản Paper 26.3 Hoàn Chỉnh'
                : 'BetterThanWolves: Complete Paper 26.3 Edition'}
            </h1>
            <p className="text-slate-600 text-[15px] leading-relaxed">
              {isVi
                ? 'Kiến trúc plugin Minecraft đa người chơi chuyển thể trọn vẹn chiều sâu chế tạo nhiều công đoạn, năng lượng cơ học độc lập, 20 máy móc công nghiệp, 5 kỷ nguyên công nghệ, nông nghiệp Hemp và chăn nuôi — hoàn toàn không cần mod client và loại bỏ hình phạt Hardcore Death.'
                : 'A complete multiplayer Minecraft plugin adapting multi-stage crafting, independent mechanical power, 20 industrial machines, 5 technology ages, Hemp agriculture, and livestock systems — zero client mods required and free of hardcore death wipes.'}
            </p>
          </div>

          <div className="pt-6 mt-6 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <button
              onClick={onExportZip}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {isVi ? 'Tải Dự Án Gradle (.zip)' : 'Download Gradle Project (.zip)'}
            </button>
            <button
              onClick={() => onNavigate('simulator')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Cog className="w-4 h-4" />
              {isVi ? 'Mô Phỏng Cơ Năng' : 'Mechanical Simulator'}
            </button>
            <button
              onClick={() => onNavigate('cicd-lobby')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              {isVi ? 'CI/CD & Resource Lobby' : 'CI/CD & Resource Lobby'}
            </button>
            <button
              onClick={() => onNavigate('code')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileCode2 className="w-4 h-4" />
              {isVi ? 'Xem Mã Nguồn Java' : 'Browse Java Sources'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[280px]">
          <img
            src="/src/assets/images/hero_windmill_workshop_1796053517278.jpg"
            alt={
              isVi
                ? 'Bản vẽ kỹ thuật xưởng cối xay gió, bánh xe nước, hộp số và lò nung BetterThanWolves'
                : 'Architectural isometric illustration of BetterThanWolves windmill, waterwheel, gearbox, and kiln workshop'
            }
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:absolute lg:inset-0"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-5">
            <p className="text-sm font-semibold text-white">
              {isVi
                ? 'Sơ đồ truyền động Wind Mill · Water Wheel · Gearbox · Mill Stone · Kiln'
                : 'Mechanical Blueprint: Wind Mill · Water Wheel · Gearbox · Mill Stone · Kiln'}
            </p>
            <p className="text-xs text-slate-200 mt-0.5">
              {isVi
                ? 'Hiển thị tương thích cả Minecraft Java và Bedrock qua Geyser/Floodgate'
                : 'Cross-compatible across Minecraft Java and Bedrock via Geyser/Floodgate'}
            </p>
          </div>
        </div>
      </section>

      {/* Full-width 4-column quantitative specification strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">{isVi ? 'Giai Đoạn Triển Khai' : 'Implementation Phases'}</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">15 / 15</p>
          <p className="mt-1 text-xs text-slate-600">{isVi ? 'Core -> CI/CD, Pack & Lobby' : 'Core -> CI/CD, Pack & Lobby'}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">{isVi ? 'Máy Móc Thực Tế' : 'Functional Machines'}</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">{MACHINES.length}</p>
          <p className="mt-1 text-xs text-slate-600">{isVi ? 'Custom Item + PDC + Lưu DB' : 'Custom Item + PDC + DB State'}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">{isVi ? 'Kỷ Nguyên Công Nghệ' : 'Technology Ages'}</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">{TECH_AGES.length}</p>
          <p className="mt-1 text-xs text-slate-600">{isVi ? 'Primitive -> Advanced Soulforge' : 'Primitive -> Advanced Soulforge'}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">{isVi ? 'Tệp Mã Nguồn & Tài Nguyên' : 'Source & Resource Files'}</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">{totalSourceFiles}</p>
          <p className="mt-1 text-xs text-slate-600">{isVi ? 'Sẵn sàng build shadowJar' : 'Ready for Gradle shadowJar'}</p>
        </div>
      </section>

      {/* Non-hardcore survival contract & Crucible engineering showcase */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-7 space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-amber-800">
              {isVi ? 'Nguyên Tắc Sinh Tồn & Tương Thích' : 'Survival & Crossplay Contract'}
            </p>
            <h2 className="text-xl font-bold text-slate-900">
              {isVi
                ? 'Chiều sâu cơ khí thực thụ — Không trừng phạt Hardcore Death'
                : 'Authentic mechanical depth — Zero Hardcore Death punishment'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm text-slate-700">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{isVi ? 'Hồi sinh bình thường & bảo toàn 100%' : 'Normal Respawn & 100% Preservation'}</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600">
                {isVi
                  ? 'Không xóa nhân vật, không khóa tài khoản, không xóa Age, nhiệm vụ hay thành tựu khi chết. Hỗ trợ Keep Inventory linh hoạt.'
                  : 'No character wipe, no death bans, no loss of Ages, quests, or unlocks on death. Supports configurable Keep Inventory.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <Smartphone className="w-4 h-4 text-amber-700 shrink-0" />
                <span>{isVi ? 'Chuẩn Java + Bedrock (Geyser/Floodgate)' : 'Java + Bedrock (Geyser/Floodgate)'}</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600">
                {isVi
                  ? 'Nhận diện UUID Floodgate tự động, dùng khối vanilla tương tác thực + fallback khi thiếu Resource Pack, GUI 1 chạm trên điện thoại.'
                  : 'Auto-detects Floodgate UUIDs, uses genuine interactable blocks with Resource Pack fallback, and single-tap mobile GUIs.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <Cog className="w-4 h-4 text-slate-700 shrink-0" />
                <span>{isVi ? 'Cơ năng độc lập & Cycle Guard' : 'Independent Power & Cycle Guard'}</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600">
                {isVi
                  ? 'RPM, Torque, Power, Efficiency, MaxLoad tính toán nhất quán. Chặn vòng lặp năng lượng vô hạn và bảo vệ quá tải.'
                  : 'Consistent RPM, Torque, Power, Efficiency, and MaxLoad physics with DFS loop guard and overload stalling.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <Layers className="w-4 h-4 text-slate-700 shrink-0" />
                <span>{isVi ? 'Tối ưu hiệu năng Multiplayer' : 'Multiplayer Performance Architecture'}</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600">
                {isVi
                  ? 'Tick tách nhịp chỉ trong chunk đã load, không quét toàn thế giới, SQLite WAL / MySQL bất đồng bộ bằng HikariCP.'
                  : 'Staggered tick scheduler limited to loaded chunks, zero full-world scans, and async HikariCP SQLite WAL / MySQL I/O.'}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[240px]">
          <img
            src="/src/assets/images/mechanical_crucible_forge_1796053517111.jpg"
            alt={
              isVi
                ? 'Minh họa nồi luyện kim Crucible, bếp Hibachi và ống thổi Bellows kết nối hộp số'
                : 'Technical isometric illustration of Crucible over stoked Hibachi fanned by mechanical Bellows'
            }
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:absolute lg:inset-0"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-5">
            <p className="text-sm font-semibold text-white">
              {isVi ? 'Age 4: Dây Chuyền Luyện Kim Stoked Flame' : 'Age 4: Stoked Flame Metallurgy Line'}
            </p>
            <p className="text-xs text-slate-200 mt-0.5">
              {isVi ? 'Gearbox -> Bellows -> Hibachi -> Crucible -> Thép Công Nghiệp' : 'Gearbox -> Bellows -> Hibachi -> Crucible -> Industrial Steel'}
            </p>
          </div>
        </div>
      </section>

      {/* 12-Phase Verification Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isVi ? 'Lộ Trình 12 Giai Đoạn & Báo Cáo Kiểm Chứng' : '12-Phase Implementation & Verification Matrix'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isVi
                ? 'Mỗi giai đoạn đều có mã nguồn Java thực tế, kiểm tra Paper API, tương thích liên module và không chứa TODO'
                : 'Every phase ships real Java code, Paper API validation, cross-module checks, and zero TODO stubs'}
            </p>
          </div>
          <button
            onClick={() => onNavigate('code')}
            className="text-xs font-semibold text-amber-800 hover:text-amber-950 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isVi ? 'Mở Trình Duyệt Mã Nguồn' : 'Open Source Explorer'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6 w-24">{isVi ? 'Giai đoạn' : 'Phase'}</th>
                <th className="py-3 px-4">{isVi ? 'Phạm vi hệ thống' : 'Subsystem Scope'}</th>
                <th className="py-3 px-4">{isVi ? 'Module Java' : 'Java Modules'}</th>
                <th className="py-3 px-6">{isVi ? 'Kiểm chứng kỹ thuật' : 'Technical Verification'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PHASE_REPORTS.map((rep) => (
                <tr key={rep.phase} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-6 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    Phase {String(rep.phase).padStart(2, '0')}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-900">{rep.title[locale]}</td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                    {rep.modules.slice(0, 3).join(', ')}
                    {rep.modules.length > 3 ? ` (+${rep.modules.length - 3})` : ''}
                  </td>
                  <td className="py-3.5 px-6 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      {rep.checks[0][locale]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
