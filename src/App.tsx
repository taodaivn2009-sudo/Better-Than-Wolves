/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Cog,
  Download,
  FileCode2,
  GitBranch,
  LayoutDashboard,
  Menu,
  SlidersHorizontal,
  Smartphone,
  X,
} from 'lucide-react';
import { CicdLobbyView } from './components/CicdLobbyView';
import { CodeExplorerView } from './components/CodeExplorerView';
import { ConfigDatabaseView } from './components/ConfigDatabaseView';
import { GuiPreviewView } from './components/GuiPreviewView';
import { MechanicalSimulatorView } from './components/MechanicalSimulatorView';
import { OverviewView } from './components/OverviewView';
import { ProgressionCodexView } from './components/ProgressionCodexView';
import { DEFAULT_CONFIG } from './data/pluginData';
import { Locale, PluginConfigState, WorkspaceSection } from './types/plugin';
import { exportGradleProjectZip, getAllProjectFiles } from './utils/configGenerator';

interface NavItem {
  id: WorkspaceSection;
  vi: string;
  en: string;
  Icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', vi: 'Tổng Quan Dự Án', en: 'Project Overview', Icon: LayoutDashboard },
  { id: 'simulator', vi: 'Mô Phỏng Cơ Năng', en: 'Power Simulator', Icon: Cog },
  { id: 'codex', vi: 'Công Nghệ & Máy Móc', en: 'Tech & Machines', Icon: BookOpen },
  { id: 'cicd-lobby', vi: 'CI/CD & Resource Lobby', en: 'CI/CD & Lobby', Icon: GitBranch },
  { id: 'gui-preview', vi: 'GUI Java & Bedrock', en: 'Java & Bedrock GUI', Icon: Smartphone },
  { id: 'code', vi: 'Mã Nguồn (15 Phase)', en: 'Java & CI Source', Icon: FileCode2 },
  { id: 'config', vi: 'Cấu Hình & Database', en: 'Config & Database', Icon: SlidersHorizontal },
];

export default function App() {
  const [locale, setLocale] = useState<Locale>('vi');
  const [section, setSection] = useState<WorkspaceSection>('overview');
  const [config, setConfig] = useState<PluginConfigState>(DEFAULT_CONFIG);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const projectFiles = useMemo(() => getAllProjectFiles(config), [config]);
  const activeNav = NAV_ITEMS.find((n) => n.id === section) ?? NAV_ITEMS[0];
  const isVi = locale === 'vi';

  const handleExportZip = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportGradleProjectZip(config);
    } finally {
      setExporting(false);
    }
  };

  const handleSelectSection = (next: WorkspaceSection) => {
    setSection(next);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F6F7F8] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center">
          <button
            onClick={() => handleSelectSection('overview')}
            className="text-left font-bold text-base tracking-tight text-slate-900 whitespace-nowrap cursor-pointer"
          >
            BetterThanWolves
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
          {NAV_ITEMS.map(({ id, vi, en, Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                onClick={() => handleSelectSection(id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-amber-300' : 'text-slate-500'}`} />
                <span className="truncate">{isVi ? vi : en}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs text-slate-500 space-y-0.5">
            <p className="font-semibold text-slate-800">Paper Edition 26.3</p>
            <p>Java 21 · Gradle · Geyser/Floodgate</p>
          </div>
          <div className="inline-flex w-full p-1 bg-slate-100 rounded-lg">
            <button
              onClick={() => setLocale('vi')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                locale === 'vi' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tiếng Việt
            </button>
            <button
              onClick={() => setLocale('en')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                locale === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="h-14 px-4 border-b border-slate-200 flex items-center justify-between">
              <span className="font-bold text-base text-slate-900">BetterThanWolves</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map(({ id, vi, en, Icon }) => {
                const active = section === id;
                return (
                  <button
                    key={id}
                    onClick={() => handleSelectSection(id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg text-sm font-medium cursor-pointer ${
                      active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{isVi ? vi : en}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <div className="inline-flex w-full p-1 bg-slate-100 rounded-lg">
                <button
                  onClick={() => setLocale('vi')}
                  className={`flex-1 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                    locale === 'vi' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Tiếng Việt
                </button>
                <button
                  onClick={() => setLocale('en')}
                  className={`flex-1 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                    locale === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  English
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left + 1 Primary Action on right */}
        <header className="h-14 lg:h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-slate-700 hover:text-slate-950 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                BetterThanWolves Paper 26.3
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {isVi ? activeNav.vi : activeNav.en}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleExportZip}
              disabled={exporting}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {exporting
                ? isVi
                  ? 'Đang đóng gói...'
                  : 'Packaging...'
                : isVi
                  ? 'Tải Gradle (.zip)'
                  : 'Export Gradle (.zip)'}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {section === 'overview' && (
            <OverviewView
              locale={locale}
              totalSourceFiles={projectFiles.length}
              onNavigate={handleSelectSection}
              onExportZip={handleExportZip}
            />
          )}
          {section === 'simulator' && (
            <MechanicalSimulatorView locale={locale} config={config} />
          )}
          {section === 'codex' && <ProgressionCodexView locale={locale} />}
          {section === 'cicd-lobby' && (
            <CicdLobbyView locale={locale} config={config} onNavigate={handleSelectSection} />
          )}
          {section === 'gui-preview' && <GuiPreviewView locale={locale} />}
          {section === 'code' && (
            <CodeExplorerView
              locale={locale}
              files={projectFiles}
              onExportZip={handleExportZip}
            />
          )}
          {section === 'config' && (
            <ConfigDatabaseView
              locale={locale}
              config={config}
              onChange={setConfig}
              onExportZip={handleExportZip}
            />
          )}
        </main>
      </div>
    </div>
  );
}
