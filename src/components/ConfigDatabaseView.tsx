import React, { useMemo, useState } from 'react';
import { Check, Copy, Database, Download, RotateCcw } from 'lucide-react';
import { CORE_SOURCE_FILES } from '../data/javaSourcesCore';
import { DEFAULT_CONFIG } from '../data/pluginData';
import { Locale, PluginConfigState } from '../types/plugin';
import { generateConfigYml, generateResourceLobbyYml } from '../utils/configGenerator';

interface ConfigDatabaseViewProps {
  locale: Locale;
  config: PluginConfigState;
  onChange: (next: PluginConfigState) => void;
  onExportZip: () => void;
}

export const ConfigDatabaseView: React.FC<ConfigDatabaseViewProps> = ({
  locale,
  config,
  onChange,
  onExportZip,
}) => {
  const isVi = locale === 'vi';
  const [previewTab, setPreviewTab] = useState<'yaml' | 'lobby' | 'sql'>('yaml');
  const [copied, setCopied] = useState(false);

  const yamlText = useMemo(() => generateConfigYml(config), [config]);
  const lobbyYamlText = useMemo(() => generateResourceLobbyYml(config), [config]);
  const sqlText = useMemo(
    () => CORE_SOURCE_FILES.find((f) => f.path.endsWith('schema.sql'))?.content ?? '',
    []
  );

  const update = <K extends keyof PluginConfigState>(key: K, val: PluginConfigState[K]) => {
    onChange({ ...config, [key]: val });
  };

  const handleCopy = async () => {
    const payload = previewTab === 'yaml' ? yamlText : previewTab === 'lobby' ? lobbyYamlText : sqlText;
    await navigator.clipboard.writeText(payload);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isVi ? 'Cấu Hình config.yml & Lược Đồ Cơ Sở Dữ Liệu' : 'config.yml Studio & Database Schema'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isVi
              ? 'Mọi thay đổi tại đây sẽ cập nhật trực tiếp vào tệp config.yml khi xuất dự án Gradle (.zip) và đồng bộ ngay với Bộ Mô Phỏng Cơ Năng.'
              : 'All parameter adjustments sync live with the Mechanical Simulator and are embedded directly into your exported Gradle project ZIP.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onChange(DEFAULT_CONFIG)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {isVi ? 'Mặc định' : 'Reset Defaults'}
          </button>
          <button
            onClick={onExportZip}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {isVi ? 'Xuất Dự Án Kèm Config' : 'Export ZIP With Config'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Interactive Tuning Controls */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          {/* Mechanical Power Tuning */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              {isVi ? '1. Năng Lượng Cơ Học & Giới Hạn Hiệu Năng' : '1. Mechanical Power & Performance Caps'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1.5">
                <span className="flex justify-between font-medium text-slate-700">
                  <span>Wind Mill Max Power</span>
                  <span className="font-mono tabular-nums text-amber-800">{config.windMillMaxPower} MP</span>
                </span>
                <input
                  type="range"
                  min={60}
                  max={300}
                  step={10}
                  value={config.windMillMaxPower}
                  onChange={(e) => update('windMillMaxPower', Number(e.target.value))}
                  className="w-full accent-amber-700"
                />
              </label>

              <label className="space-y-1.5">
                <span className="flex justify-between font-medium text-slate-700">
                  <span>Water Wheel Max Power</span>
                  <span className="font-mono tabular-nums text-amber-800">{config.waterWheelMaxPower} MP</span>
                </span>
                <input
                  type="range"
                  min={40}
                  max={240}
                  step={10}
                  value={config.waterWheelMaxPower}
                  onChange={(e) => update('waterWheelMaxPower', Number(e.target.value))}
                  className="w-full accent-amber-700"
                />
              </label>

              <label className="space-y-1.5">
                <span className="flex justify-between font-medium text-slate-700">
                  <span>{isVi ? 'Giới hạn trục Axle' : 'Max Axle Span'}</span>
                  <span className="font-mono tabular-nums text-slate-900">{config.maxAxleDistance} blocks</span>
                </span>
                <input
                  type="range"
                  min={4}
                  max={24}
                  value={config.maxAxleDistance}
                  onChange={(e) => update('maxAxleDistance', Number(e.target.value))}
                  className="w-full accent-amber-700"
                />
              </label>

              <label className="space-y-1.5">
                <span className="flex justify-between font-medium text-slate-700">
                  <span>{isVi ? 'Giới hạn máy / Chunk' : 'Max Machines / Chunk'}</span>
                  <span className="font-mono tabular-nums text-slate-900">{config.maxMachinesPerChunk}</span>
                </span>
                <input
                  type="range"
                  min={8}
                  max={64}
                  step={4}
                  value={config.maxMachinesPerChunk}
                  onChange={(e) => update('maxMachinesPerChunk', Number(e.target.value))}
                  className="w-full accent-amber-700"
                />
              </label>
            </div>
          </div>

          {/* Gameplay Multipliers */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              {isVi ? '2. Chế Tạo, Nông Nghiệp, Chăn Nuôi & Thực Phẩm' : '2. Crafting, Farming, Livestock & Food'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1.5">
                <span className="flex justify-between font-medium text-slate-700">
                  <span>{isVi ? 'Tốc độ chế tạo' : 'Crafting Speed'}</span>
                  <span className="font-mono tabular-nums">{config.craftingSpeedMultiplier.toFixed(1)}x</span>
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={2.5}
                  step={0.1}
                  value={config.craftingSpeedMultiplier}
                  onChange={(e) => update('craftingSpeedMultiplier', Number(e.target.value))}
                  className="w-full accent-amber-700"
                />
              </label>

              <label className="space-y-1.5">
                <span className="flex justify-between font-medium text-slate-700">
                  <span>{isVi ? 'Tốc độ lớn cây trồng' : 'Crop Growth Speed'}</span>
                  <span className="font-mono tabular-nums">{config.cropGrowthMultiplier.toFixed(1)}x</span>
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={2.5}
                  step={0.1}
                  value={config.cropGrowthMultiplier}
                  onChange={(e) => update('cropGrowthMultiplier', Number(e.target.value))}
                  className="w-full accent-amber-700"
                />
              </label>

              <label className="space-y-1.5">
                <span className="flex justify-between font-medium text-slate-700">
                  <span>{isVi ? 'Tỷ lệ cỏ dại' : 'Weed Spawn Rate'}</span>
                  <span className="font-mono tabular-nums">{Math.round(config.weedSpawnRate * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={0.25}
                  step={0.01}
                  value={config.weedSpawnRate}
                  onChange={(e) => update('weedSpawnRate', Number(e.target.value))}
                  className="w-full accent-amber-700"
                />
              </label>

              <label className="space-y-1.5">
                <span className="flex justify-between font-medium text-slate-700">
                  <span>{isVi ? 'Tỷ lệ ngộ độc thịt sống' : 'Raw Food Poisoning'}</span>
                  <span className="font-mono tabular-nums">{Math.round(config.foodPoisoningChance * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={0.3}
                  step={0.02}
                  value={config.foodPoisoningChance}
                  onChange={(e) => update('foodPoisoningChance', Number(e.target.value))}
                  className="w-full accent-amber-700"
                />
              </label>
            </div>
          </div>

          {/* Database & Feature Toggles */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              {isVi ? '3. Lưu Trữ SQLite/MySQL, Sinh Tồn & Tương Thích Bedrock' : '3. Storage, Non-Hardcore Survival & Bedrock'}
            </h2>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-700">{isVi ? 'Hệ quản trị CSDL:' : 'Database Engine:'}</span>
              <div className="inline-flex p-1 bg-slate-100 rounded-lg">
                {(['sqlite', 'mysql'] as const).map((engine) => (
                  <button
                    key={engine}
                    onClick={() => update('databaseType', engine)}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      config.databaseType === engine
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {engine === 'sqlite' ? 'SQLite (Default)' : 'MySQL / MariaDB'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {(
                [
                  ['keepInventoryOnDeath', isVi ? 'Giữ hành trang khi chết (Keep Inventory)' : 'Keep Inventory on Death'],
                  ['bedrockCompatibility', isVi ? 'Tương thích Bedrock (Geyser/Floodgate)' : 'Bedrock Compatibility (Geyser)'],
                  ['resourcePackFallback', isVi ? 'Fallback khi thiếu Resource Pack' : 'Resource Pack Fallback'],
                  ['enableFarming', isVi ? 'Bật hệ thống Nông nghiệp' : 'Enable Farming System'],
                  ['enableAnimals', isVi ? 'Bật hệ thống Chăn nuôi' : 'Enable Animal Husbandry'],
                  ['enableFood', isVi ? 'Bật hệ thống Thực phẩm' : 'Enable Food & Spoilage'],
                  ['enableQuests', isVi ? 'Bật hệ thống Nhiệm vụ' : 'Enable Quest System'],
                  ['profilerDebugMode', isVi ? 'Bật Profiler Debug Mode' : 'Enable Profiler Debug'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <span className="text-slate-700 font-medium">{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(config[key])}
                    onChange={(e) => update(key, e.target.checked)}
                    className="accent-amber-700 w-4 h-4 shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>
          {/* Section 4: Resource Pack & Resource Lobby */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              {isVi ? '4. Resource Pack & Sảnh Chờ (resource-lobby.yml)' : '4. Resource Pack & Resource Lobby (resource-lobby.yml)'}
            </h2>

            <div className="grid grid-cols-1 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-medium text-slate-700">Java Resource Pack Direct HTTPS URL</span>
                <input
                  type="text"
                  value={config.javaPackUrl}
                  onChange={(e) => update('javaPackUrl', e.target.value)}
                  className="w-full px-3 py-2 font-mono text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-amber-700"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-medium text-slate-700">Java Pack SHA-1 (40 hex)</span>
                  <input
                    type="text"
                    value={config.javaPackSha1}
                    onChange={(e) => update('javaPackSha1', e.target.value)}
                    className="w-full px-3 py-2 font-mono text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-amber-700"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-slate-700">{isVi ? 'Thế giới sảnh chờ' : 'Lobby World Name'}</span>
                  <input
                    type="text"
                    value={config.lobbyWorld}
                    onChange={(e) => update('lobbyWorld', e.target.value)}
                    className="w-full px-3 py-2 font-mono text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-amber-700"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    ['lobbyEnabled', isVi ? 'Bật Resource Lobby khi đăng nhập' : 'Enable Resource Lobby on Join'],
                    ['javaPackRequired', isVi ? 'Bắt buộc tải Resource Pack' : 'Require Resource Pack'],
                    ['lobbyRequireButton', isVi ? 'Yêu cầu bấm nút XÁC NHẬN VÀO GAME' : 'Require Confirm Button'],
                    ['lobbyBlockTeleport', isVi ? 'Chặn teleport & portal khỏi sảnh' : 'Block Teleport & Portals'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    <span className="text-slate-700 font-medium">{label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(config[key])}
                      onChange={(e) => update(key, e.target.checked)}
                      className="accent-amber-700 w-4 h-4 shrink-0"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Live YAML & SQL Schema Preview */}
        <div className="xl:col-span-6 bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden flex flex-col max-h-[760px]">
          <div className="px-4 py-3 bg-[#1E293B] border-b border-slate-700 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-900/60 rounded-lg">
              <button
                onClick={() => setPreviewTab('yaml')}
                className={`px-3 py-1 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                  previewTab === 'yaml' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                config.yml
              </button>
              <button
                onClick={() => setPreviewTab('lobby')}
                className={`px-3 py-1 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                  previewTab === 'lobby' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                resource-lobby.yml
              </button>
              <button
                onClick={() => setPreviewTab('sql')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                  previewTab === 'sql' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Database className="w-3 h-3" />
                schema.sql
              </button>
            </div>

            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-100 bg-slate-700 hover:bg-slate-600 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? (isVi ? 'Đã chép' : 'Copied') : isVi ? 'Sao chép' : 'Copy'}
            </button>
          </div>

          <pre className="p-4 overflow-auto font-mono text-xs leading-relaxed text-slate-100 whitespace-pre">
            {previewTab === 'yaml' ? yamlText : previewTab === 'lobby' ? lobbyYamlText : sqlText}
          </pre>
        </div>
      </div>
    </div>
  );
};
