import {
	BookOpen,
	CheckCircle2,
	FileText,
	RotateCcw,
	Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { OpenUiBlock } from "./openui-block";
import {
	type CitationCandidateSpec,
	compileCitationsToOpenUI,
} from "./openui-library";

type VaultEntry = {
	identifier: string;
	title: string;
	authors: string;
	year: string;
	status: "indexed" | "imported-via-openui";
};

type PinnedEvidence = {
	claim: string;
	quote: string;
	sourcePath: string;
	stance: string;
};

const DEMO_CANDIDATES: CitationCandidateSpec[] = [
	{
		title: "Attention Is All You Need",
		identifier: "arXiv:1706.03762",
		authors: "Vaswani et al.",
		year: "2017",
		note: "核心注意力架构参考文献，可直接通过标识符解析元数据并入库",
	},
	{
		title: "OpenUI: Generative UI Language for Agent Applications",
		identifier: "doi:10.1145/openui.2026",
		authors: "OpenUI Contributors",
		year: "2026",
		note: "用于对比生成式交互卡片在学术文献工作流中的操作效率提升",
	},
	{
		title: "Retrieval-Augmented Scientific Literature Reading",
		identifier: "arXiv:2408.01234",
		authors: "Chen & Lin",
		year: "2024",
		note: "可与当前批注库中的引文自动去重并建立双向 Wiki 链接",
	},
];

const EVIDENCE_OPENUI_SOURCE = [
	`ev_1 = EvidenceNoteCard("结构化交互卡片可缩短引文核对耗时", "Researchers completed citation verification and vault filing directly from inline cards without switching panes.", "notes/reading-workflow.md", "supports", "引用到回答")`,
	`ev_2 = EvidenceNoteCard("按 DOI / arXiv 标识符导入可保持库内目录幂等", "lookupSubmit deduplicates by normalized identifier before writing BibTeX entries and PDF metadata.", "papers/indexing-spec.md", "context", "引用到回答")`,
	`root = ResearchCard("关键文献证据片段", "点击按钮即可将对应摘录与路径插入当前研究笔记", [ev_1, ev_2], "OpenUI Evidence")`,
].join("\n");

const INITIAL_VAULT: VaultEntry[] = [
	{
		identifier: "doi:10.1000/litthread.spec",
		title: "LitThread Local-First Research Workspace Architecture",
		authors: "Elsewhere High Team",
		year: "2026",
		status: "indexed",
	},
];

/**
 * Standalone browser-safe OpenUI interactive preview studio for LitThread (`?window=openui-demo`).
 * Demonstrates CitationImportItem & EvidenceNoteCard actions without requiring a Tauri desktop host.
 */
export function OpenUiDemoRoot() {
	const [resetTick, setResetTick] = useState(0);
	const [vaultEntries, setVaultEntries] = useState<VaultEntry[]>(INITIAL_VAULT);
	const [pinnedEvidence, setPinnedEvidence] = useState<PinnedEvidence[]>([]);
	const [logs, setLogs] = useState<Array<{ id: string; text: string }>>([
		{
			id: "init",
			text: "已加载研究对话上下文与本地文献库示例（共 1 篇已建索引文献）。",
		},
	]);

	const appendLog = (keyPrefix: string, text: string) => {
		setLogs((prev) => [{ id: `${keyPrefix}-${Date.now()}`, text }, ...prev]);
	};

	const citationOpenUiSource = useMemo(
		() =>
			compileCitationsToOpenUI({
				title: "推荐导入的关联文献（OpenUI 交互卡片）",
				subtitle: "点击「导入此文献」即可调用导入管线并刷新右侧本地文献库",
				items: DEMO_CANDIDATES,
				badge: "OpenUI",
				importLabel: "导入此文献",
				importedLabel: "已导入",
			}),
		[],
	);

	const handleDemoImport = async (identifier: string) => {
		const spec = DEMO_CANDIDATES.find((item) => item.identifier === identifier);
		if (!spec) return;
		setVaultEntries((prev) => {
			if (prev.some((entry) => entry.identifier === identifier)) return prev;
			return [
				{
					identifier: spec.identifier,
					title: spec.title,
					authors: spec.authors ?? "",
					year: spec.year ?? "",
					status: "imported-via-openui",
				},
				...prev,
			];
		});
		appendLog(
			`import-${spec.identifier}`,
			`已通过 OpenUI CitationImportItem 导入并刷新文献库：${spec.identifier}（${spec.title}）`,
		);
	};

	const handleSelectEvidence = (detail: PinnedEvidence) => {
		setPinnedEvidence((prev) => {
			if (prev.some((item) => item.claim === detail.claim)) return prev;
			return [detail, ...prev];
		});
		appendLog(
			`evidence-${detail.claim}`,
			`已通过 OpenUI EvidenceNoteCard 钉选证据：${detail.claim}`,
		);
	};

	const handleReset = () => {
		setResetTick((n) => n + 1);
		setVaultEntries(INITIAL_VAULT);
		setPinnedEvidence([]);
		setLogs([
			{
				id: `reset-${Date.now()}`,
				text: "已重置 LitThread × OpenUI 演示工作台。",
			},
		]);
	};

	return (
		<div
			className="min-h-screen bg-background text-foreground"
			data-openui-litthread-demo="true"
		>
			<header className="border-b border-border bg-card/80 px-6 py-3.5">
				<div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
					<div className="flex items-center gap-2.5">
						<span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
							<BookOpen className="size-4" aria-hidden />
						</span>
						<div>
							<h1 className="text-sm font-semibold">
								LitThread × OpenUI · 交互式论文引文与证据工作台
							</h1>
							<p className="text-xs text-muted-foreground">
								基于 @openuidev/react-lang 将检索问答中的引文直接一键导入本地库
							</p>
						</div>
					</div>
					<Button
						type="button"
						variant="outline"
						size="sm"
						className="gap-1.5"
						onClick={handleReset}
					>
						<RotateCcw className="size-3.5" aria-hidden />
						重置演示
					</Button>
				</div>
			</header>

			<main className="mx-auto grid max-w-6xl gap-6 p-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
				<section className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-5 shadow-xs">
					<div className="flex items-center gap-2 text-xs font-medium text-primary">
						<Sparkles className="size-3.5" aria-hidden />
						<span>AI 科研助手回复流（实时渲染 ```openui 代码块）</span>
					</div>
					<p className="text-sm leading-relaxed text-muted-foreground">
						我根据你当前阅读的论文上下文检索到 3 篇高相关参考资料，并提取了 2
						条可验证证据片段。你可以直接在下方卡片点击操作，无需手动复制 DOI
						或切窗导入：
					</p>

					<OpenUiBlock
						key={`cite-${resetTick}`}
						code={citationOpenUiSource}
						onImportCitation={handleDemoImport}
					/>

					<OpenUiBlock
						key={`evidence-${resetTick}`}
						code={EVIDENCE_OPENUI_SOURCE}
						onSelectEvidence={handleSelectEvidence}
					/>
				</section>

				<aside className="space-y-4">
					<div className="rounded-xl border border-border bg-card p-5 shadow-xs">
						<div className="mb-3 flex items-center justify-between">
							<h2 className="text-sm font-semibold">
								本地文献库（{vaultEntries.length} 篇）
							</h2>
							<span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
								实时同步
							</span>
						</div>
						<ul className="space-y-2.5" data-litthread-vault-list="true">
							{vaultEntries.map((entry) => (
								<li
									key={entry.identifier}
									className="rounded-lg border border-border/80 bg-muted/20 px-3 py-2.5"
								>
									<div className="flex items-start justify-between gap-2">
										<div className="min-w-0">
											<div className="text-sm font-medium leading-snug">
												{entry.title}
											</div>
											<div className="mt-0.5 text-xs text-muted-foreground">
												{entry.authors} · {entry.year} ·{" "}
												<span className="font-mono">{entry.identifier}</span>
											</div>
										</div>
										<span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
											<CheckCircle2 className="size-3" aria-hidden />
											{entry.status === "imported-via-openui"
												? "OpenUI 新导入"
												: "已索引"}
										</span>
									</div>
								</li>
							))}
						</ul>
					</div>

					<div className="rounded-xl border border-border bg-card p-5 shadow-xs">
						<h2 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold">
							<FileText className="size-4 text-primary" aria-hidden />
							研究笔记引用区（{pinnedEvidence.length} 条）
						</h2>
						{pinnedEvidence.length ? (
							<ul className="space-y-2">
								{pinnedEvidence.map((item) => (
									<li
										key={item.claim}
										className="rounded-lg border border-border/80 bg-muted/20 p-3 text-xs"
									>
										<div className="font-medium text-foreground">
											{item.claim}
										</div>
										<div className="mt-1 italic text-muted-foreground">
											“{item.quote}”
										</div>
										<div className="mt-1 font-mono text-[11px] text-muted-foreground">
											来源: {item.sourcePath} ({item.stance})
										</div>
									</li>
								))}
							</ul>
						) : (
							<p className="text-xs text-muted-foreground">
								点击左侧证据卡的「引用到回答」，将摘录钉选至当前研究笔记。
							</p>
						)}
					</div>

					<div className="rounded-xl border border-border bg-muted/30 p-4 text-xs">
						<div className="mb-1.5 font-semibold text-foreground">
							OpenUI 操作日志
						</div>
						<ul className="space-y-1 text-muted-foreground">
							{logs.slice(0, 4).map((entry) => (
								<li key={entry.id}>{entry.text}</li>
							))}
						</ul>
					</div>
				</aside>
			</main>
		</div>
	);
}
