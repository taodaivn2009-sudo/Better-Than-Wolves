import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Search } from 'lucide-react';
import { Locale, PluginSourceFile } from '../types/plugin';

interface CodeExplorerViewProps {
  locale: Locale;
  files: PluginSourceFile[];
  onExportZip: () => void;
}

export const CodeExplorerView: React.FC<CodeExplorerViewProps> = ({
  locale,
  files,
  onExportZip,
}) => {
  const isVi = locale === 'vi';
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path ?? '');
  const [phaseFilter, setPhaseFilter] = useState<number>(0);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((f) => {
      const phaseOk = phaseFilter === 0 || f.phase === phaseFilter;
      const searchOk =
        !q ||
        f.path.toLowerCase().includes(q) ||
        f.module.toLowerCase().includes(q) ||
        f.summary.vi.toLowerCase().includes(q) ||
        f.summary.en.toLowerCase().includes(q);
      return phaseOk && searchOk;
    });
  }, [files, phaseFilter, search]);

  const activeFile =
    files.find((f) => f.path === selectedPath) ?? filteredFiles[0] ?? files[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadSingle = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.path.split('/').pop() ?? 'source.java';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const lines = activeFile ? activeFile.content.split('\n') : [];

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isVi ? 'Mã Nguồn Java & CI/CD Đầy Đủ (15 Giai Đoạn)' : 'Complete Java & CI/CD Source Explorer (15 Phases)'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isVi
              ? `${files.length} tệp dự án Gradle thực tế: Paper API 26.3, HikariCP SQLite/MySQL, GitHub Actions CI/CD, Java/Bedrock Resource Packs, Resource Lobby và JUnit 5 Tests.`
              : `${files.length} production Gradle project files: Paper API 26.3, HikariCP SQLite/MySQL, GitHub Actions CI/CD, Java/Bedrock Resource Packs, Resource Lobby, and JUnit 5 Tests.`}
          </p>
        </div>

        <button
          onClick={onExportZip}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          {isVi ? 'Tải Toàn Bộ Dự Án (.zip)' : 'Download Full Project (.zip)'}
        </button>
      </div>

      {/* Phase filter bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => setPhaseFilter(0)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            phaseFilter === 0
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          {isVi ? `Tất cả (${files.length})` : `All (${files.length})`}
        </button>
        {Array.from({ length: 15 }, (_, i) => i + 1).map((p) => (
          <button
            key={p}
            onClick={() => setPhaseFilter(p)}
            className={`px-2.5 py-1.5 text-xs font-mono font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              phaseFilter === p
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            P{p}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* File Tree */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col max-h-[680px]">
          <div className="p-3 border-b border-slate-200">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isVi ? 'Lọc tệp hoặc class...' : 'Filter files or classes...'}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-amber-700"
              />
            </div>
          </div>

          <div className="overflow-y-auto divide-y divide-slate-100">
            {filteredFiles.map((file) => {
              const active = activeFile?.path === file.path;
              const shortName = file.path.split('/').pop();
              return (
                <button
                  key={file.path}
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer ${
                    active ? 'bg-amber-50 text-slate-950' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold truncate">
                      <FileCode2 className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-amber-700' : 'text-slate-400'}`} />
                      <span className="truncate">{shortName}</span>
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 shrink-0">P{file.phase}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{file.path}</p>
                </button>
              );
            })}
            {filteredFiles.length === 0 && (
              <div className="p-6 text-center text-xs text-slate-500">
                {isVi ? 'Không tìm thấy tệp phù hợp.' : 'No matching source files.'}
              </div>
            )}
          </div>
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8 bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden flex flex-col max-h-[680px]">
          {activeFile && (
            <>
              <div className="px-4 py-3 bg-[#1E293B] border-b border-slate-700 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-slate-100 truncate">
                    {activeFile.path}
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5 truncate">
                    Phase {activeFile.phase} · {activeFile.summary[locale]}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-100 bg-slate-700 hover:bg-slate-600 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? (isVi ? 'Đã chép' : 'Copied') : isVi ? 'Sao chép' : 'Copy'}
                  </button>
                  <button
                    onClick={handleDownloadSingle}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-100 bg-slate-700 hover:bg-slate-600 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {isVi ? 'Tải tệp' : 'Save File'}
                  </button>
                </div>
              </div>

              <div className="overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-100">
                <table className="w-full border-collapse">
                  <tbody>
                    {lines.map((line, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/60">
                        <td className="pr-4 text-right select-none text-slate-500 tabular-nums w-10 align-top">
                          {idx + 1}
                        </td>
                        <td className="whitespace-pre text-slate-100">{line || ' '}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
