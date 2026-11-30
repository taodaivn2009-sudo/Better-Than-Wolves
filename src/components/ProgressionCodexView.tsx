import React, { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import {
  ANIMALS,
  CRAFTING_RECIPES,
  CROPS,
  FOODS,
  MACHINES,
  TECH_AGES,
} from '../data/pluginData';
import { Locale, MachineCategory } from '../types/plugin';

interface ProgressionCodexViewProps {
  locale: Locale;
}

type CodexTab = 'ages' | 'machines' | 'recipes' | 'farming' | 'animals' | 'food';

export const ProgressionCodexView: React.FC<ProgressionCodexViewProps> = ({ locale }) => {
  const isVi = locale === 'vi';
  const [activeTab, setActiveTab] = useState<CodexTab>('ages');
  const [selectedAge, setSelectedAge] = useState<number>(1);
  const [machineFilter, setMachineFilter] = useState<'all' | MachineCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [completedQuests, setCompletedQuests] = useState<Set<string>>(
    () => new Set(['q_age1_wood', 'q_age1_stump'])
  );

  const toggleQuest = (id: string) => {
    setCompletedQuests((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredMachines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MACHINES.filter((m) => {
      const catOk = machineFilter === 'all' || m.category === machineFilter;
      const searchOk =
        !q ||
        m.name.vi.toLowerCase().includes(q) ||
        m.name.en.toLowerCase().includes(q) ||
        m.functionDesc.vi.toLowerCase().includes(q) ||
        m.functionDesc.en.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [machineFilter, searchQuery]);

  const currentAgeObj = TECH_AGES.find((a) => a.id === selectedAge) ?? TECH_AGES[0];

  const tabs: { id: CodexTab; vi: string; en: string }[] = [
    { id: 'ages', vi: '5 Kỷ Nguyên & Nhiệm Vụ', en: '5 Ages & Quests' },
    { id: 'machines', vi: '20 Máy Móc', en: '20 Machines' },
    { id: 'recipes', vi: 'Chế Tạo Đa Công Đoạn', en: 'Multi-Stage Crafting' },
    { id: 'farming', vi: 'Nông Nghiệp & Hemp', en: 'Farming & Hemp' },
    { id: 'animals', vi: 'Chăn Nuôi', en: 'Animal Husbandry' },
    { id: 'food', vi: 'Thực Phẩm & Bảo Quản', en: 'Food & Cooking' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isVi ? 'Bách Khoa Công Nghệ, Máy Móc & Sinh Tồn' : 'Technology Progression, Machines & Survival Codex'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isVi
              ? 'Toàn bộ dữ liệu gameplay của BetterThanWolves Paper 26.3: 5 Age, 20 máy móc có CustomModelData & fallback Bedrock, công thức không thể bỏ qua công đoạn, 8 giống cây và 5 loài vật nuôi.'
              : 'Complete BetterThanWolves Paper 26.3 gameplay specification: 5 Ages, 20 machines with CustomModelData & Bedrock fallback, gated recipes, 8 crops, and 5 livestock species.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isVi ? tab.vi : tab.en}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: 5 AGES & QUESTS */}
      {activeTab === 'ages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-2">
            {TECH_AGES.map((age) => {
              const active = age.id === selectedAge;
              const doneCount = age.quests.filter((q) => completedQuests.has(q.id)).length;
              return (
                <button
                  key={age.id}
                  onClick={() => setSelectedAge(age.id)}
                  className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm">{age.name[locale]}</span>
                    <span
                      className={`font-mono tabular-nums text-xs ${
                        active ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {doneCount}/{age.quests.length}
                    </span>
                  </div>
                  <p className={`text-xs mt-1 leading-relaxed ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {age.subtitle[locale]}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <p className="text-xs font-medium text-amber-800">
                {isVi ? 'Điều kiện mở khóa' : 'Unlock Requirement'} · {currentAgeObj.unlockCondition[locale]}
              </p>
              <h2 className="text-xl font-bold text-slate-900 mt-1">{currentAgeObj.name[locale]}</h2>
              <p className="text-sm text-slate-600 mt-1">{currentAgeObj.subtitle[locale]}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {isVi ? 'Công thức trọng tâm' : 'Key Multi-Stage Recipes'}
                </h3>
                <ul className="space-y-2 text-sm text-slate-700">
                  {currentAgeObj.keyRecipes.map((r, i) => (
                    <li key={i} className="pb-2 border-b border-slate-100 last:border-none">
                      {r[locale]}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {isVi ? 'Phần thưởng & Máy mở khóa' : 'Rewards & Unlocked Machines'}
                </h3>
                <p className="text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3">
                  {currentAgeObj.machines.join(' · ')}
                </p>
                <ul className="space-y-1.5 text-sm text-slate-700 pt-1">
                  {currentAgeObj.rewards.map((rew, i) => (
                    <li key={i}>{rew[locale]}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {isVi ? 'Danh Sách Nhiệm Vụ (Lưu Vĩnh Viễn)' : 'Persistent Quests (Click to Test Progress)'}
                </h3>
                <span className="text-xs text-slate-500">
                  {isVi ? 'Bấm để đánh dấu hoàn thành thử nghiệm' : 'Click any quest to toggle completion'}
                </span>
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {currentAgeObj.quests.map((quest) => {
                  const done = completedQuests.has(quest.id);
                  return (
                    <button
                      key={quest.id}
                      onClick={() => toggleQuest(quest.id)}
                      className="w-full text-left px-4 py-3.5 hover:bg-slate-50 transition-colors flex items-start justify-between gap-4 cursor-pointer"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              done
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {done && <Check className="w-3 h-3" />}
                          </span>
                          <span className={done ? 'line-through text-slate-500' : ''}>
                            {quest.title[locale]}
                          </span>
                          <span className="text-xs font-normal text-slate-400">· {quest.type}</span>
                        </div>
                        <p className="text-xs text-slate-600 pl-6">{quest.objective[locale]}</p>
                      </div>
                      <span className="text-xs font-medium text-amber-800 shrink-0">
                        {quest.reward[locale]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 20 MACHINES */}
      {activeTab === 'machines' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', vi: 'Tất cả (20)', en: 'All (20)' },
                  { id: 'generator', vi: 'Nguồn phát', en: 'Generators' },
                  { id: 'transmission', vi: 'Truyền động', en: 'Transmission' },
                  { id: 'processing', vi: 'Chế biến', en: 'Processing' },
                  { id: 'thermal', vi: 'Nhiệt & Luyện kim', en: 'Thermal' },
                  { id: 'automation', vi: 'Tự động hóa', en: 'Automation' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setMachineFilter(cat.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    machineFilter === cat.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isVi ? cat.vi : cat.en}
                </button>
              ))}
            </div>

            <div className="relative min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isVi ? 'Tìm máy móc...' : 'Search machines...'}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-amber-700"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5">{isVi ? 'Máy móc' : 'Machine'}</th>
                  <th className="py-3 px-4">Age</th>
                  <th className="py-3 px-4 text-right">{isVi ? 'Cơ năng / RPM' : 'Power / RPM'}</th>
                  <th className="py-3 px-4">{isVi ? 'Chức năng & Kiểm tra vận hành' : 'Function & Operational Check'}</th>
                  <th className="py-3 px-5">{isVi ? 'CMD / Bedrock Fallback' : 'CMD / Bedrock Fallback'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMachines.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 align-top">
                      <p className="font-semibold text-slate-900 whitespace-nowrap">{m.name[locale]}</p>
                      <p className="text-xs text-slate-500 font-mono">{m.baseBlock}</p>
                    </td>
                    <td className="py-3.5 px-4 align-top font-mono tabular-nums text-xs font-semibold text-slate-700 whitespace-nowrap">
                      Age {m.age}
                    </td>
                    <td className="py-3.5 px-4 align-top text-right font-mono tabular-nums text-xs whitespace-nowrap">
                      {m.outputPower ? (
                        <span className="font-semibold text-amber-800">+{m.outputPower} MP</span>
                      ) : m.requiredPower > 0 ? (
                        <span className="text-slate-900">
                          {m.requiredPower} MP / {m.requiredRpm} RPM
                        </span>
                      ) : (
                        <span className="text-slate-500">{isVi ? 'Nhiệt / Thủ công' : 'Thermal / Manual'}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 align-top max-w-md">
                      <p className="text-xs font-medium text-slate-900">{m.functionDesc[locale]}</p>
                      <p className="text-xs text-slate-500 mt-1">{m.operationalCheck[locale]}</p>
                    </td>
                    <td className="py-3.5 px-5 align-top text-xs text-slate-600">
                      <span className="font-mono tabular-nums text-slate-800">#{m.customModelData}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span>{m.bedrockFallback}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: RECIPES */}
      {activeTab === 'recipes' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">
              {isVi ? 'Chuỗi Chế Tạo Đa Công Đoạn (Chặn Bỏ Qua Trên Crafting Table)' : 'Multi-Stage Crafting Matrix (Vanilla Bypass Blocked)'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isVi
                ? 'Bao gồm chuỗi Gai Dầu bắt buộc: Hemp Seeds -> Hemp Plant -> Mill Stone (Hemp Fiber) -> Hemp Rope -> Sail -> Wind Mill'
                : 'Includes mandatory Hemp chain: Hemp Seeds -> Hemp Plant -> Mill Stone (Hemp Fiber) -> Hemp Rope -> Sail -> Wind Mill'}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5">{isVi ? 'Công thức' : 'Recipe'}</th>
                  <th className="py-3 px-4">{isVi ? 'Trạm chế tạo' : 'Station'}</th>
                  <th className="py-3 px-4">{isVi ? 'Nguyên liệu đầu vào' : 'Inputs'}</th>
                  <th className="py-3 px-4">{isVi ? 'Đầu ra & Phụ phẩm' : 'Output & Byproduct'}</th>
                  <th className="py-3 px-5 text-right">{isVi ? 'Thời gian / Cơ năng / Tỷ lệ' : 'Time / Power / Rate'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {CRAFTING_RECIPES.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {rec.name[locale]}
                      <span className="block text-xs font-normal text-slate-500">Age {rec.age}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-amber-800 whitespace-nowrap">
                      {rec.station}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">{rec.inputs.join(' + ')}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-900">
                      <span className="font-medium">{rec.outputs.join(', ')}</span>
                      {rec.byproduct && (
                        <span className="block text-slate-500 mt-0.5">
                          {isVi ? 'Phụ phẩm: ' : 'Byproduct: '}
                          {rec.byproduct}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {rec.durationSec}s · {rec.requiredPower} MP · {rec.successRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: FARMING */}
      {activeTab === 'farming' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">
              {isVi ? 'Hệ Thống Nông Nghiệp 8 Loại Cây Trồng & Cỏ Dại' : '8-Crop Farming, Irrigation & Weed Control System'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isVi
                ? 'Hemp (Gai Dầu) là mắt xích trung tâm dẫn tới Kỷ Nguyên Cơ Khí. Sử dụng Planter + Screw Pump để loại bỏ cỏ dại và tự động hóa tưới tiêu.'
                : 'Hemp is the essential bottleneck into the Mechanical Age. Combine Planters with Screw Pumps for weed-free automated hydration.'}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5">{isVi ? 'Cây trồng' : 'Crop'}</th>
                  <th className="py-3 px-4 text-right">{isVi ? 'Giai đoạn / Thời gian' : 'Stages / Growth'}</th>
                  <th className="py-3 px-4 text-right">{isVi ? 'Ánh sáng' : 'Min Light'}</th>
                  <th className="py-3 px-4">{isVi ? 'Cỏ dại & Đất' : 'Weeds & Soil'}</th>
                  <th className="py-3 px-5">{isVi ? 'Thu hoạch & Ứng dụng' : 'Yield & Role'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {CROPS.map((crop) => (
                  <tr key={crop.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-semibold text-slate-900 whitespace-nowrap">{crop.name[locale]}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {crop.stages} stages · {crop.growthMinutes}m
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                      Lv.{crop.minLight}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {crop.weedRisk} · {crop.soilQualityBonus}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-700">
                      <span className="font-medium text-slate-900">{crop.drops}</span>
                      <span className="block text-slate-500 mt-0.5">{crop.keyUse[locale]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: ANIMALS */}
      {activeTab === 'animals' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">
              {isVi ? 'Chăn Nuôi Cân Bằng & Quản Lý Chuồng Trại' : 'Balanced Animal Husbandry & Pen Management'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isVi
                ? 'Vật nuôi không chết đói đột ngột gây ức chế; khi thiếu thức ăn chỉ tạm dừng tạo tài nguyên và sinh sản cho tới khi được chăm sóc.'
                : 'Livestock never suffer sudden starvation wipeouts; hungry animals simply pause production and breeding until fed.'}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5">{isVi ? 'Loài vật' : 'Species'}</th>
                  <th className="py-3 px-4">{isVi ? 'Thức ăn ưa thích' : 'Feed'}</th>
                  <th className="py-3 px-4 text-right">{isVi ? 'Chu kỳ đói / Sinh sản' : 'Hunger / Breed'}</th>
                  <th className="py-3 px-4">{isVi ? 'Sản phẩm' : 'Products'}</th>
                  <th className="py-3 px-5">{isVi ? 'Cơ chế bảo vệ chuồng' : 'Pen & Care Rule'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ANIMALS.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-semibold text-slate-900 whitespace-nowrap">{a.name[locale]}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">{a.favoriteFood}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {a.hungerIntervalMin}m / {a.breedCooldownMin}m
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-900">{a.products}</td>
                    <td className="py-3.5 px-5 text-xs text-slate-600">{a.protectionNote[locale]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: FOOD */}
      {activeTab === 'food' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">
              {isVi ? 'Hệ Thống Thực Phẩm, Nấu Cauldron & Bảo Quản' : 'Food Quality, Cauldron Cooking & Preservation'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isVi
                ? 'Thịt sống có tỷ lệ ngộ độc nhẹ (12%), món nấu Cauldron tăng chất lượng và thời hạn bảo quản qua PDC timestamp.'
                : 'Raw meat carries mild 12% poisoning risk, while Cauldron dishes and salt curing maximize saturation and shelf life.'}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5">{isVi ? 'Món ăn' : 'Food Item'}</th>
                  <th className="py-3 px-4">{isVi ? 'Chế biến tại' : 'Station'}</th>
                  <th className="py-3 px-4 text-right">{isVi ? 'No / Bão hòa' : 'Hunger / Sat'}</th>
                  <th className="py-3 px-4 text-right">{isVi ? 'Hạn bảo quản' : 'Shelf Life'}</th>
                  <th className="py-3 px-4">{isVi ? 'Chất lượng & Ngộ độc' : 'Tier & Risk'}</th>
                  <th className="py-3 px-5">{isVi ? 'Thành phần' : 'Ingredients'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {FOODS.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-semibold text-slate-900 whitespace-nowrap">{f.name[locale]}</td>
                    <td className="py-3.5 px-4 text-xs text-amber-800 font-medium">{f.station}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-900">
                      +{f.hungerRestore} / {f.saturation.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                      {f.shelfLifeHours}h
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {f.qualityTiers} · {f.poisonRisk}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600">{f.ingredients}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
