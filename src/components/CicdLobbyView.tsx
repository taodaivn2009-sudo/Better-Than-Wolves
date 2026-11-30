import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  GitBranch,
  Lock,
  Monitor,
  Package,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Terminal,
  XCircle,
} from 'lucide-react';
import { Locale, PluginConfigState, WorkspaceSection } from '../types/plugin';

interface CicdLobbyViewProps {
  locale: Locale;
  config: PluginConfigState;
  onNavigate: (section: WorkspaceSection) => void;
}

type UpgradeTab = 'lobby' | 'cicd' | 'resourcepack' | 'testing';

type PackStatus =
  | 'NOT_SENT'
  | 'SENT_WAITING'
  | 'ACCEPTED'
  | 'DOWNLOADED'
  | 'SUCCESSFULLY_LOADED'
  | 'BEDROCK_GEYSER_VERIFIED'
  | 'BEDROCK_UNVERIFIABLE'
  | 'DECLINED'
  | 'FAILED_DOWNLOAD'
  | 'INVALID_URL'
  | 'DISCARDED'
  | 'TIMED_OUT';

const TEST_MATRIX_16 = [
  { id: 1, vi: 'Java player vào server lần đầu -> đưa về spawn thế giới chính sau xác nhận', en: 'Java first-time join -> routes to main world spawn after confirm', unitTested: true },
  { id: 2, vi: 'Java player đã tải Resource Pack (SUCCESSFULLY_LOADED) -> mở nút xác nhận', en: 'Java player with SUCCESSFULLY_LOADED -> unlocks confirm button', unitTested: true },
  { id: 3, vi: 'Java player từ chối Resource Pack (DECLINED) -> giữ trong sảnh, hiện THỬ TẢI LẠI', en: 'Java player DECLINED -> held in lobby with RETRY button', unitTested: true },
  { id: 4, vi: 'Java player tải thất bại (FAILED / INVALID_URL) -> chặn xác nhận, cho retry', en: 'Java FAILED / INVALID_URL -> blocks confirm, offers retry', unitTested: true },
  { id: 5, vi: 'Bedrock player kết nối qua Geyser/Floodgate -> nhận diện UUID tự động', en: 'Bedrock player via Geyser/Floodgate -> auto UUID detection', unitTested: true },
  { id: 6, vi: 'Bedrock player nhận Bedrock Resource Pack -> phân biệt rõ trạng thái xác minh được/không', en: 'Bedrock pack delivery -> distinguishes verifiable vs unverifiable', unitTested: true },
  { id: 7, vi: 'Người chơi thoát giữa lúc tải -> giữ nguyên bản ghi btw_lobby_return trong DB', en: 'Disconnect mid-download -> preserves btw_lobby_return snapshot in DB', unitTested: true },
  { id: 8, vi: 'Người chơi kết nối lại -> không ghi đè tọa độ sinh tồn bằng tọa độ sảnh chờ', en: 'Reconnect -> does not overwrite survival coordinates with lobby spawn', unitTested: true },
  { id: 9, vi: 'Nhấn XÁC NHẬN VÀO GAME -> khôi phục tọa độ, GameMode, Health, Food, XP', en: 'Confirm entry -> restores coordinates, GameMode, Health, Food, XP', unitTested: true },
  { id: 10, vi: 'Cố dịch chuyển hoặc đi vào Portal Nether/End khỏi sảnh -> bị LobbyProtectionListener chặn', en: 'Unauthorized teleport/portal escape -> cancelled by LobbyProtectionListener', unitTested: false },
  { id: 11, vi: 'Người chơi không có quyền btw.lobby.bypass gọi lệnh bypass -> bị từ chối', en: 'Non-admin /btw lobby bypass attempt -> denied by permission check', unitTested: false },
  { id: 12, vi: 'Server restart khi có người trong sảnh -> SQLite giữ nguyên btw_lobby_return', en: 'Server restart during lobby wait -> SQLite preserves btw_lobby_return', unitTested: false },
  { id: 13, vi: 'Vị trí thế giới cũ không còn hợp lệ -> tự động fallback về spawn thế giới chính', en: 'Deleted/invalid prior world -> safely falls back to destination spawn', unitTested: true },
  { id: 14, vi: 'Hai người chơi Java & Bedrock tải đồng thời -> session & retry tách biệt hoàn toàn', en: 'Concurrent Java & Bedrock sessions -> isolated retries and statuses', unitTested: true },
  { id: 15, vi: 'GitHub Actions build.yml & release.yml biên dịch JAR + đính kèm Pack thành công', en: 'GitHub Actions build.yml & release.yml build JARs & attach Packs', unitTested: false },
  { id: 16, vi: 'GitHub Actions khi unit test lỗi -> dừng pipeline, xuất log lỗi và chặn Release', en: 'GitHub Actions test failure -> fails build, uploads test report, blocks Release', unitTested: false },
];

export const CicdLobbyView: React.FC<CicdLobbyViewProps> = ({
  locale,
  config,
  onNavigate,
}) => {
  const isVi = locale === 'vi';
  const [tab, setTab] = useState<UpgradeTab>('lobby');

  // Interactive Resource Lobby Simulator state
  const [clientPlatform, setClientPlatform] = useState<'java' | 'bedrock'>('java');
  const [firstJoin, setFirstJoin] = useState<boolean>(false);
  const [oldWorldValid, setOldWorldValid] = useState<boolean>(true);
  const [inLobby, setInLobby] = useState<boolean>(true);
  const [packStatus, setPackStatus] = useState<PackStatus>('SENT_WAITING');
  const [retries, setRetries] = useState<number>(0);
  const [eventLog, setEventLog] = useState<string[]>([
    '[JOIN] Captured survival snapshot in btw_lobby_return (world @ 248.5, 71.0, -112.5 | SURVIVAL | HP 18.0 | Food 17).',
    '[LOBBY] Teleported player to btw_resource_lobby (0.5, 80.0, 0.5). Security locks engaged.',
    '[PACK] Dispatched Java Resource Pack v1.0.0 with SHA-1 checksum.',
  ]);

  // Interactive CI/CD simulator state
  const [ciMode, setCiMode] = useState<'pass' | 'fail'>('pass');

  const pushLog = (msg: string) => {
    setEventLog((prev) => [msg, ...prev].slice(0, 8));
  };

  const isPackReady =
    config.lobbyAllowSkip ||
    packStatus === 'SUCCESSFULLY_LOADED' ||
    packStatus === 'BEDROCK_GEYSER_VERIFIED' ||
    (!config.lobbyRequireDownload && packStatus === 'BEDROCK_UNVERIFIABLE');

  const isFailure =
    packStatus === 'DECLINED' ||
    packStatus === 'FAILED_DOWNLOAD' ||
    packStatus === 'INVALID_URL' ||
    packStatus === 'DISCARDED' ||
    packStatus === 'TIMED_OUT';

  const resetSession = (platform: 'java' | 'bedrock') => {
    setClientPlatform(platform);
    setInLobby(true);
    setRetries(0);
    if (platform === 'bedrock') {
      const next: PackStatus = config.bedrockUseGeyserPack
        ? 'BEDROCK_GEYSER_VERIFIED'
        : 'BEDROCK_UNVERIFIABLE';
      setPackStatus(next);
      pushLog(
        `[JOIN] Floodgate UUID detected (Bedrock). Status: ${next} (use-geyser-pack=${config.bedrockUseGeyserPack}).`
      );
    } else {
      setPackStatus('SENT_WAITING');
      pushLog('[JOIN] Java client entered btw_resource_lobby. ResourcePackRequest sent via Paper API.');
    }
  };

  const applyPackStatus = (status: PackStatus) => {
    setInLobby(true);
    setPackStatus(status);
    if (status === 'ACCEPTED' || status === 'DOWNLOADED') {
      pushLog(
        `[EVENT] PlayerResourcePackStatusEvent=${status}. Confirmation remains LOCKED until SUCCESSFULLY_LOADED.`
      );
    } else if (status === 'SUCCESSFULLY_LOADED') {
      pushLog('[EVENT] SUCCESSFULLY_LOADED verified! Confirm button unlocked in LobbyGUI.');
    } else {
      pushLog(`[EVENT] Resource pack status -> ${status}. Survival world access remains blocked.`);
    }
  };

  const handleConfirm = () => {
    if (!isPackReady) {
      pushLog(`[BLOCKED] Confirmation rejected: status=${packStatus} is not verified loaded.`);
      return;
    }
    setInLobby(false);
    const dest = firstJoin
      ? `${config.destinationWorld} spawn (first join)`
      : oldWorldValid
        ? 'world (248.5, 71.0, -112.5) + GameMode/HP/Food/XP restored'
        : `${config.destinationWorld} spawn (prior world invalid -> fallback)`;
    pushLog(`[CONFIRMED] Returned player safely to ${dest}. Cleared btw_lobby_return row.`);
  };

  const handleRetry = () => {
    if (retries >= config.packRetryLimit) {
      pushLog(`[RETRY] Limit reached (${retries}/${config.packRetryLimit}). Player advised to reconnect.`);
      return;
    }
    const nextRetries = retries + 1;
    setRetries(nextRetries);
    setPackStatus('SENT_WAITING');
    pushLog(`[RETRY] Attempt ${nextRetries}/${config.packRetryLimit}: Re-dispatched Resource Pack.`);
  };

  const handleSecurityTest = (action: 'teleport' | 'unauth_bypass' | 'restart' | 'admin_bypass') => {
    if (action === 'teleport') {
      pushLog('[SECURITY] Cancelled PlayerTeleportEvent / Portal escape while player is in btw_resource_lobby.');
    } else if (action === 'unauth_bypass') {
      pushLog('[SECURITY] Blocked /btw lobby bypass: sender lacks btw.lobby.bypass permission.');
    } else if (action === 'restart') {
      setInLobby(true);
      pushLog('[RECOVERY] Server restarted while in lobby -> original survival location preserved in SQLite btw_lobby_return.');
    } else if (action === 'admin_bypass') {
      setInLobby(false);
      pushLog('[AUDIT] Admin executed /btw lobby bypass -> logged to console & restored player to survival.');
    }
  };

  const tabs: { id: UpgradeTab; vi: string; en: string }[] = [
    { id: 'lobby', vi: 'Sảnh Chờ Resource Lobby', en: 'Resource Lobby Simulator' },
    { id: 'cicd', vi: 'GitHub Actions CI/CD', en: 'GitHub Actions CI/CD' },
    { id: 'resourcepack', vi: 'Resource Pack (Java & Bedrock)', en: 'Dual Resource Packs' },
    { id: 'testing', vi: 'Ma Trận 16 Ca Kiểm Thử', en: '16-Case Test Matrix' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {isVi
                ? 'GitHub CI/CD, Resource Pack Tự Động & Sảnh Chờ Resource Lobby'
                : 'GitHub CI/CD, Auto Resource Pack & Resource Lobby'}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {isVi
                ? 'Tích hợp trực tiếp vào BetterThanWolves Paper 26.3: tự động biên dịch JAR & Release trên GitHub, phân phối Resource Pack độc lập Java/Bedrock và sảnh chờ btw_resource_lobby khóa tương tác trước khi xác nhận.'
                : 'Integrated directly into BetterThanWolves Paper 26.3: automated JAR & Release workflows, dual Java/Bedrock Resource Packs, and locked btw_resource_lobby staging.'}
            </p>
          </div>
          <button
            onClick={() => onNavigate('code')}
            className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isVi ? 'Xem Mã Nguồn Phase 13–15' : 'Inspect Phase 13–15 Code'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isVi ? t.vi : t.en}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: INTERACTIVE RESOURCE LOBBY SIMULATOR */}
      {tab === 'lobby' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Controls */}
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {isVi ? 'Điều Khiển Kịch Bản Đăng Nhập' : 'Login & Pack Status Controls'}
              </h2>
              <div className="inline-flex p-1 bg-slate-100 rounded-lg">
                <button
                  onClick={() => resetSession('java')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    clientPlatform === 'java' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  Java
                </button>
                <button
                  onClick={() => resetSession('bedrock')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    clientPlatform === 'bedrock' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Bedrock
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="flex items-center justify-between p-2.5 border border-slate-200 rounded-lg cursor-pointer">
                <span>{isVi ? 'Người chơi lần đầu' : 'First-time player'}</span>
                <input
                  type="checkbox"
                  checked={firstJoin}
                  onChange={(e) => setFirstJoin(e.target.checked)}
                  className="accent-amber-700"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 border border-slate-200 rounded-lg cursor-pointer">
                <span>{isVi ? 'Thế giới cũ hợp lệ' : 'Prior world valid'}</span>
                <input
                  type="checkbox"
                  checked={oldWorldValid}
                  onChange={(e) => setOldWorldValid(e.target.checked)}
                  className="accent-amber-700"
                />
              </label>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600">
                {isVi
                  ? 'Mô phỏng sự kiện Paper ResourcePackStatusEvent (7 trạng thái):'
                  : 'Trigger Paper ResourcePackStatusEvent (all 7 states):'}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    'ACCEPTED',
                    'DOWNLOADED',
                    'SUCCESSFULLY_LOADED',
                    'DECLINED',
                    'FAILED_DOWNLOAD',
                    'INVALID_URL',
                    'DISCARDED',
                    'TIMED_OUT',
                  ] as PackStatus[]
                ).map((st) => (
                  <button
                    key={st}
                    onClick={() => applyPackStatus(st)}
                    className={`px-2.5 py-2 text-[11px] font-mono font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                      packStatus === st
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-600">
                {isVi ? 'Kiểm thử khóa bảo mật & phục hồi sự cố:' : 'Security Lock & Recovery Edge Cases:'}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleSecurityTest('teleport')}
                  className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-left cursor-pointer"
                >
                  {isVi ? 'Thử Teleport / Portal' : 'Attempt Teleport Escape'}
                </button>
                <button
                  onClick={() => handleSecurityTest('unauth_bypass')}
                  className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-left cursor-pointer"
                >
                  {isVi ? 'Thử lệnh bypass (không quyền)' : 'Unauthorized Bypass Cmd'}
                </button>
                <button
                  onClick={() => handleSecurityTest('restart')}
                  className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-left cursor-pointer"
                >
                  {isVi ? 'Giả lập Server Restart' : 'Simulate Server Restart'}
                </button>
                <button
                  onClick={() => handleSecurityTest('admin_bypass')}
                  className="px-3 py-2 text-xs font-medium bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100 rounded-lg text-left cursor-pointer"
                >
                  /btw lobby bypass (Audit)
                </button>
              </div>
            </div>
          </div>

          {/* Live Lobby Screen + Saved Return Snapshot + Audit Log */}
          <div className="xl:col-span-7 space-y-5">
            <div className="bg-[#181C24] border border-slate-700 rounded-xl p-6 text-slate-100 space-y-4">
              {/* BossBar (Strictly indeterminate / stage-based — zero fake % bar) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className={isPackReady ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                    {!inLobby
                      ? isVi
                        ? 'ĐÃ VÀO THẾ GIỚI SINH TỒN'
                        : 'IN SURVIVAL WORLD'
                      : isPackReady
                        ? 'RESOURCE READY — XÁC NHẬN VÀO GAME'
                        : `BETTER THAN WOLVES — ${packStatus}`}
                  </span>
                  <span className="text-slate-400">
                    {clientPlatform === 'bedrock' ? 'Bedrock Touch UI' : 'Java Adventure UI'} · Retry {retries}/{config.packRetryLimit}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full w-full transition-colors ${
                      !inLobby || isPackReady
                        ? 'bg-emerald-500'
                        : isFailure
                          ? 'bg-rose-500'
                          : 'bg-amber-500'
                    }`}
                  />
                </div>
              </div>

              {/* Exact Lobby Prompt Box */}
              <div className="bg-[#0F131A] border border-slate-700 rounded-lg p-5 font-mono text-xs text-center space-y-2">
                <p className="text-slate-500">================================</p>
                {!inLobby ? (
                  <>
                    <p className="text-emerald-400 font-bold text-sm">CHÀO MỪNG TRỞ LẠI THẾ GIỚI SINH TỒN</p>
                    <p className="text-slate-300">
                      {firstJoin
                        ? `Spawn thế giới chính: ${config.destinationWorld}`
                        : oldWorldValid
                          ? 'Đã khôi phục: world (248.5, 71.0, -112.5) · SURVIVAL · HP 18 · Food 17'
                          : `Thế giới cũ không hợp lệ -> Fallback về ${config.destinationWorld} spawn`}
                    </p>
                  </>
                ) : isPackReady ? (
                  <>
                    <p className="text-emerald-400 font-bold text-sm">RESOURCE READY</p>
                    <p className="text-slate-200">Gói tài nguyên đã sẵn sàng!</p>
                    <p className="text-slate-300">Bạn có thể vào thế giới sinh tồn.</p>
                  </>
                ) : isFailure ? (
                  <>
                    <p className="text-rose-400 font-bold text-sm">RESOURCE PACK ERROR ({packStatus})</p>
                    <p className="text-slate-300">
                      {packStatus === 'DECLINED'
                        ? 'Bạn đã từ chối Resource Pack bắt buộc. Không thể vào thế giới chính.'
                        : 'Không thể tải gói tài nguyên. Vui lòng thử tải lại hoặc thoát server.'}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-amber-300 font-bold text-sm">BETTER THAN WOLVES — RESOURCE LOADING</p>
                    <p className="text-slate-300">Đang chuẩn bị thế giới...</p>
                    <p className="text-slate-200">Trạng thái: {packStatus} (chưa xác minh áp dụng xong)</p>
                    <p className="text-slate-400">Vui lòng chờ trong giây lát — không hiển thị phần trăm tải giả.</p>
                  </>
                )}
                <p className="text-slate-500">================================</p>

                {/* Interactive GUI Buttons */}
                <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                  {inLobby ? (
                    <>
                      <button
                        onClick={handleConfirm}
                        className={`px-4 py-2.5 rounded-lg font-sans text-xs font-bold transition-colors cursor-pointer ${
                          isPackReady
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                      >
                        [ XÁC NHẬN VÀO GAME ]
                      </button>
                      <button
                        onClick={handleRetry}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg font-sans text-xs font-bold bg-amber-700 hover:bg-amber-600 text-white cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        [ THỬ TẢI LẠI ]
                      </button>
                      <button
                        onClick={() => pushLog('[QUIT] Player safely disconnected from btw_resource_lobby; snapshot retained.')}
                        className="px-4 py-2.5 rounded-lg font-sans text-xs font-bold bg-rose-800 hover:bg-rose-700 text-white cursor-pointer"
                      >
                        [ THOÁT SERVER ]
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => resetSession(clientPlatform)}
                      className="px-4 py-2 rounded-lg font-sans text-xs font-semibold bg-slate-700 hover:bg-slate-600 text-white cursor-pointer"
                    >
                      {isVi ? 'Chạy lại lượt đăng nhập mới' : 'Replay Join Flow'}
                    </button>
                  )}
                </div>
              </div>

              {/* Active Security Locks & Audit Console */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-[#0F131A] border border-slate-800 rounded-lg p-3.5 space-y-1.5">
                  <p className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    {isVi ? 'Khóa Bảo Mật Sảnh Chờ' : 'Active Lobby Security Locks'}
                  </p>
                  <p className="text-slate-400">
                    {inLobby
                      ? isVi
                        ? 'Đang khóa: Phá/Đặt block · Sát thương · Dùng vật phẩm · Lệnh · Teleport · Portal Nether/End · Máy móc'
                        : 'Locked: Break/Place · Damage · Items · Commands · Teleports · Nether/End Portals · Machines'
                      : isVi
                        ? 'Đã gỡ khóa sảnh chờ — người chơi hoạt động bình thường trong thế giới sinh tồn.'
                        : 'Lobby locks released — player operating normally in survival.'}
                  </p>
                </div>

                <div className="bg-[#0F131A] border border-slate-800 rounded-lg p-3.5 space-y-1.5">
                  <p className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                    {isVi ? 'Nhật Ký Kiểm Toán (Server Log)' : 'Server & Audit Log'}
                  </p>
                  <div className="space-y-1 font-mono text-[11px] text-slate-300 max-h-28 overflow-y-auto">
                    {eventLog.map((line, i) => (
                      <p key={i} className="leading-snug">
                        {line}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GITHUB ACTIONS CI/CD */}
      {tab === 'cicd' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {isVi ? 'Quy Trình Tự Động Biên Dịch & Phát Hành GitHub Actions' : 'Automated GitHub Actions Build & Release Pipeline'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  .github/workflows/build.yml · .github/workflows/test.yml · .github/workflows/release.yml
                </p>
              </div>
              <div className="inline-flex p-1 bg-slate-100 rounded-lg">
                <button
                  onClick={() => setCiMode('pass')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    ciMode === 'pass' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {isVi ? 'Kịch bản Build Thành Công' : 'Passing Build Report'}
                </button>
                <button
                  onClick={() => setCiMode('fail')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    ciMode === 'fail' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {isVi ? 'Kịch bản Test Lỗi (Chặn Release)' : 'Failing Test (Release Blocked)'}
                </button>
              </div>
            </div>

            {/* Step Summary Table */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2.5 px-4">{isVi ? 'Thông số Báo Cáo Build' : 'Build Report Metric'}</th>
                      <th className="py-2.5 px-4">{isVi ? 'Giá trị' : 'Output Value'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    <tr>
                      <td className="py-2.5 px-4 font-sans text-slate-600">Build Status</td>
                      <td className={`py-2.5 px-4 font-bold ${ciMode === 'pass' ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {ciMode === 'pass' ? 'SUCCESS' : 'FAILED (Unit Test Gate)'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-sans text-slate-600">Java Version</td>
                      <td className="py-2.5 px-4 text-slate-900">21 (Eclipse Temurin · Ubuntu Latest)</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-sans text-slate-600">Paper API Target</td>
                      <td className="py-2.5 px-4 text-slate-900">Paper 26.3 (1.21.4-R0.1-SNAPSHOT)</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-sans text-slate-600">Plugin Version</td>
                      <td className="py-2.5 px-4 text-slate-900 tabular-nums">{config.resourcePackVersion}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-sans text-slate-600">Test Results</td>
                      <td className="py-2.5 px-4 text-slate-900">
                        {ciMode === 'pass'
                          ? 'PowerNetworkTest + ProgressionSurvivalTest + ResourceLobbyAndPackTest: PASS'
                          : 'ResourceLobbyAndPackTest.java:36 — AssertionFailedError (Placeholder URL rejected)'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-sans text-slate-600">Artifacts (30-day retention)</td>
                      <td className="py-2.5 px-4 text-slate-900">
                        {ciMode === 'pass'
                          ? `BetterThanWolves.jar · BetterThanWolves-${config.resourcePackVersion}.jar`
                          : 'gradle-test-failure-reports (JAR & Release publication aborted)'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-5 bg-[#0F172A] text-slate-100 rounded-xl p-5 font-mono text-xs space-y-3">
                <p className="text-amber-300 font-semibold flex items-center gap-2">
                  <GitBranch className="w-4 h-4" />
                  {isVi ? 'Cấu trúc GitHub Repository Chuẩn' : 'Standard GitHub Repository Layout'}
                </p>
                <pre className="text-slate-300 leading-relaxed whitespace-pre">{`BetterThanWolves/
├── .github/workflows/
│   ├── build.yml       # push main/develop, PR, dispatch
│   ├── release.yml     # tag v*.*.* -> JAR + RP + SHA-1
│   └── test.yml        # JUnit 5 verification
├── src/
│   ├── main/java/com/betterthanwolves/
│   │   ├── resourcepack/
│   │   ├── lobby/
│   │   └── github/BuildInfoManager.java
│   └── test/java/com/betterthanwolves/
├── resourcepack/
│   ├── java/           # pack.mcmeta + models + anims
│   └── bedrock/        # manifest.json + .mcpack
├── scripts/package-resourcepacks.sh
├── docs/INSTALL_AND_ADMIN_GUIDE.md
├── build.gradle.kts & settings.gradle.kts
├── README.md & LICENSE`}</pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DUAL RESOURCE PACKS */}
      {tab === 'resourcepack' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-amber-700" />
              <h2 className="text-lg font-bold text-slate-900">Java Edition Resource Pack</h2>
            </div>
            <p className="text-xs text-slate-600">
              {isVi
                ? 'Phân phối qua GitHub Releases Direct HTTPS URL + SHA-1. Sử dụng Paper Adventure ResourcePackRequest API và kiểm tra đầy đủ 7 trạng thái.'
                : 'Distributed via GitHub Releases HTTPS URL + SHA-1 using Paper Adventure ResourcePackRequest API across all 7 status states.'}
            </p>
            <div className="space-y-2 text-xs text-slate-700 border-t border-slate-100 pt-3">
              <p><strong>17 Custom Models (CMD 10001–10020):</strong> Wind Mill, Water Wheel, Hand Crank, Axle, Gearbox, Mill Stone, Mechanical Saw, Kiln, Hibachi, Bellows, Cauldron, Crucible, Soulforge, Hopper, Pulley, Screw Pump, Planter.</p>
              <p><strong>Custom Textures (CMD 11001–11020):</strong> Hemp Stalk, Hemp Seeds, Hemp Fiber, Hemp Rope, Windmill Sail, Wood Gear, Firebrick, Industrial Steel, Soulforged Steel.</p>
              <p><strong>Animations (.png.mcmeta):</strong> Wind Mill quay, Water Wheel quay, Gearbox ăn khớp, Mill Stone xay, Mechanical Saw cắt.</p>
              <p><strong>UI Icons (CMD 13001–13006):</strong> Age, Technology, Machine, Recipe, Quest, Mechanical Power.</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-emerald-700" />
              <h2 className="text-lg font-bold text-slate-900">Bedrock Edition Pack (.mcpack / Geyser)</h2>
            </div>
            <p className="text-xs text-slate-600">
              {isVi
                ? 'Đóng gói độc lập trong resourcepack/bedrock/ — không giả định dùng trực tiếp pack Java. Gửi tự động khi Bedrock kết nối qua Geyser/Floodgate.'
                : 'Built independently under resourcepack/bedrock/ — never assumes Java pack compatibility. Delivered via Geyser during Bedrock handshake.'}
            </p>
            <div className="space-y-2 text-xs text-slate-700 border-t border-slate-100 pt-3">
              <p><strong>Bedrock Manifest:</strong> format_version 2, UUID header/module cố định, min_engine_version [1, 21, 0].</p>
              <p><strong>Animations & Geometry:</strong> animations/btw_machines.animation.json (spin/mesh/grind/cut) + terrain/item atlases.</p>
              <p><strong>Verification Honesty:</strong> BedrockResourcePackHandler phân biệt rạch ròi GEYSER_MANAGED_VERIFIED và UNVERIFIABLE_FALLBACK.</p>
              <p><strong>Touch Confirm GUI:</strong> Nút cảm ứng cỡ lớn 1 chạm (XÁC NHẬN VÀO GAME / THỬ TẢI LẠI / THOÁT SERVER).</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: 16-CASE TESTING MATRIX */}
      {tab === 'testing' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isVi ? 'Ma Trận 16 Trường Hợp Kiểm Thử Bắt Buộc (Phần 8)' : 'Mandatory 16-Case Verification Matrix (Part 8)'}
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                {isVi
                  ? 'Minh bạch trạng thái kiểm thử: Phân tách rõ logic đã viết JUnit 5 trong dự án và các ca tích hợp yêu cầu chạy trên máy chủ Paper 26.3 + Geyser thực tế & GitHub Actions runner.'
                  : 'Transparent QA accounting: clearly separates JUnit 5 logic tests included in the repository from live Paper 26.3 + Geyser & GitHub runner integration checks.'}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {isVi
                  ? 'Cần đẩy lên GitHub & chạy Paper 26.3 để xác nhận thực địa 16/16'
                  : 'Push to GitHub & run live Paper 26.3 server to complete field sign-off'}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5 w-16">#</th>
                  <th className="py-3 px-4">{isVi ? 'Kịch bản kiểm thử' : 'Test Scenario'}</th>
                  <th className="py-3 px-5 text-right">{isVi ? 'Phạm vi xác minh hiện tại' : 'Current Verification Scope'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {TEST_MATRIX_16.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono tabular-nums font-semibold text-slate-500">
                      {String(item.id).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-4 text-slate-900 font-medium">{item[locale]}</td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      {item.unitTested ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <Check className="w-3.5 h-3.5" />
                          {isVi ? 'Đã viết JUnit 5 + Mô phỏng UI' : 'JUnit 5 Authored + UI Simulated'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-800 font-semibold">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          {isVi ? 'Chờ chạy thực tế Paper 26.3 / GitHub Runner' : 'Pending Live Paper 26.3 / GitHub Runner'}
                        </span>
                      )}
                    </td>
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
