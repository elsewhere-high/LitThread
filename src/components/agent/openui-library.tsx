import {
	createLibrary,
	defineComponent,
	useRenderNode,
	useTriggerAction,
} from "@openuidev/react-lang";
import { Check, Code2, FilePlus2, Quote, Sparkles } from "lucide-react";
import { createContext, useContext } from "react";
import { z } from "zod/v4";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/core/utils";

/**
 * LitThread OpenUI Component Library (`@openuidev/react-lang`).
 *
 * Enables research assistant messages (```openui / ```openui-lang blocks) to
 * render interactive citation-import and evidence-selection cards wired to
 * LitThread's existing `lookupSubmit` pipeline with no Rust/Tauri IPC changes.
 */

export interface OpenUiImportState {
	importedIds: string[];
	importingId: string | null;
}

export const OpenUiImportStateContext = createContext<OpenUiImportState>({
	importedIds: [],
	importingId: null,
});

const CitationImportItem = defineComponent({
	name: "CitationImportItem",
	description:
		"Displays a bibliographic citation with an interactive button to import it into the local LitThread vault.",
	props: z.object({
		title: z.string().describe("Paper or work title"),
		identifier: z
			.string()
			.describe("DOI, arXiv ID, PMID, ISBN, or URL passed to lookupSubmit"),
		authors: z.string().default("").describe("Author summary string"),
		year: z.string().default("").describe("Publication year"),
		note: z.string().default("").describe("Why this citation is relevant"),
		imported: z
			.boolean()
			.default(false)
			.describe("Whether the citation is already present in the vault"),
		importing: z
			.boolean()
			.default(false)
			.describe("Whether import is currently running"),
		importLabel: z.string().default("Import").describe("Button label"),
		importedLabel: z
			.string()
			.default("Imported")
			.describe("Label shown once imported"),
	}),
	component: ({ props }) => {
		const triggerAction = useTriggerAction();
		const importState = useContext(OpenUiImportStateContext);
		const isImported =
			props.imported || importState.importedIds.includes(props.identifier);
		const isImporting =
			props.importing || importState.importingId === props.identifier;
		const disabled = isImported || isImporting || !props.identifier;
		return (
			<div
				data-openui-citation-item={props.identifier}
				className="flex items-start justify-between gap-3 rounded-lg border border-border/80 bg-background/70 px-3 py-2.5"
			>
				<div className="min-w-0 flex-1 space-y-1">
					<div className="text-sm font-medium leading-snug text-foreground">
						{props.title}
					</div>
					{props.authors || props.year ? (
						<div className="text-xs text-muted-foreground">
							{[props.authors, props.year].filter(Boolean).join(" · ")}
						</div>
					) : null}
					<div className="font-mono text-[11px] text-muted-foreground">
						{props.identifier}
					</div>
					{props.note ? (
						<p className="text-xs leading-relaxed text-muted-foreground">
							{props.note}
						</p>
					) : null}
				</div>
				<Button
					type="button"
					size="sm"
					variant={isImported ? "secondary" : "default"}
					disabled={disabled}
					className="shrink-0 gap-1.5"
					onClick={() =>
						void triggerAction(`Import ${props.identifier}`, undefined, {
							type: "import_citation",
							params: {
								identifier: props.identifier,
								title: props.title,
							},
						})
					}
				>
					{isImported ? (
						<Check className="size-3.5" aria-hidden />
					) : (
						<FilePlus2 className="size-3.5" aria-hidden />
					)}
					{isImported ? props.importedLabel : props.importLabel}
				</Button>
			</div>
		);
	},
});

const EvidenceNoteCard = defineComponent({
	name: "EvidenceNoteCard",
	description:
		"Interactive evidence card linking a paper passage to a research claim.",
	props: z.object({
		claim: z.string().describe("Claim or research question"),
		quote: z.string().describe("Supporting or contradicting excerpt"),
		sourcePath: z
			.string()
			.default("")
			.describe("Vault-relative paper or note path"),
		stance: z
			.enum(["supports", "contradicts", "context"])
			.default("supports")
			.describe("Evidential stance"),
		citeLabel: z
			.string()
			.default("Cite in reply")
			.describe("Action button label"),
	}),
	component: ({ props }) => {
		const triggerAction = useTriggerAction();
		const badgeClass =
			props.stance === "contradicts"
				? "bg-destructive/15 text-destructive"
				: props.stance === "context"
					? "bg-muted text-muted-foreground"
					: "bg-primary/15 text-primary";
		return (
			<div className="space-y-1.5 rounded-lg border border-border/80 bg-muted/20 px-3 py-2.5">
				<div className="flex items-center justify-between gap-2">
					<span
						className={cn(
							"inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
							badgeClass,
						)}
					>
						<Quote className="size-3" aria-hidden />
						{props.stance}
					</span>
					{props.sourcePath ? (
						<span className="truncate font-mono text-[11px] text-muted-foreground">
							{props.sourcePath}
						</span>
					) : null}
				</div>
				<div className="text-sm font-medium text-foreground">{props.claim}</div>
				<blockquote className="border-l-2 border-border pl-2.5 text-xs italic text-muted-foreground">
					{props.quote}
				</blockquote>
				<div className="flex justify-end">
					<Button
						type="button"
						size="sm"
						variant="outline"
						className="h-7 text-xs"
						onClick={() =>
							void triggerAction(`Cite ${props.claim}`, undefined, {
								type: "select_evidence",
								params: {
									claim: props.claim,
									quote: props.quote,
									sourcePath: props.sourcePath,
									stance: props.stance,
								},
							})
						}
					>
						{props.citeLabel}
					</Button>
				</div>
			</div>
		);
	},
});

const ResearchCard = defineComponent({
	name: "ResearchCard",
	description:
		"Root interactive OpenUI research desk card containing citation imports and evidence items.",
	props: z.object({
		title: z.string().describe("Card heading"),
		subtitle: z.string().default("").describe("Optional context summary"),
		children: z
			.array(z.union([CitationImportItem.ref, EvidenceNoteCard.ref]))
			.describe("Ordered citation or evidence items"),
		badge: z.string().default("OpenUI").describe("Badge text"),
		sourceToggleLabel: z
			.string()
			.default("")
			.describe("Optional toggle label to inspect OpenUI source"),
	}),
	component: ({ props }) => {
		const renderNode = useRenderNode();
		const triggerAction = useTriggerAction();
		return (
			<div
				data-openui-research-card="true"
				className="my-3 space-y-2.5 rounded-xl border border-border bg-card p-3.5 shadow-xs"
			>
				<div className="flex items-start justify-between gap-2">
					<div className="min-w-0 space-y-0.5">
						<div className="flex items-center gap-2">
							<span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
								<Sparkles className="size-3" aria-hidden />
								{props.badge}
							</span>
							<h4 className="truncate text-sm font-semibold text-foreground">
								{props.title}
							</h4>
						</div>
						{props.subtitle ? (
							<p className="text-xs text-muted-foreground">{props.subtitle}</p>
						) : null}
					</div>
					{props.sourceToggleLabel ? (
						<button
							type="button"
							className="inline-flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
							onClick={() =>
								void triggerAction("Toggle OpenUI source", undefined, {
									type: "toggle_source",
									params: {},
								})
							}
						>
							<Code2 className="size-3.5" aria-hidden />
							{props.sourceToggleLabel}
						</button>
					) : null}
				</div>
				<div className="space-y-2">{renderNode(props.children)}</div>
			</div>
		);
	},
});

export const litthreadOpenUiLibrary = createLibrary({
	root: "ResearchCard",
	components: [ResearchCard, CitationImportItem, EvidenceNoteCard],
});

export const LITTHREAD_OPENUI_SYSTEM_PROMPT = litthreadOpenUiLibrary.prompt({
	preamble:
		"You are LitThread, a local research assistant that presents verifiable citations and evidence snippets as interactive OpenUI cards.",
	additionalRules: [
		"Use ResearchCard as root with CitationImportItem for DOI/arXiv papers to import and EvidenceNoteCard for claims backed by excerpts.",
	],
	examples: [
		`root = ResearchCard("Related Citations", "Select references to import into your vault", [
  CitationImportItem("Attention Is All You Need", "arXiv:1706.03762", "Vaswani et al.", "2017", "Foundational Transformer paper")
])`,
	],
});

export interface CitationCandidateSpec {
	title: string;
	identifier: string;
	authors?: string;
	year?: string;
	note?: string;
	imported?: boolean;
}

function lit(value: string): string {
	return JSON.stringify(value);
}

/**
 * Compiles citation candidates into declarative OpenUI Lang for LitThread's
 * interactive reference-import card.
 */
export function compileCitationsToOpenUI(opts: {
	title: string;
	subtitle?: string;
	items: CitationCandidateSpec[];
	badge?: string;
	importLabel?: string;
	importedLabel?: string;
	sourceToggleLabel?: string;
}): string {
	const lines: string[] = [];
	const refs: string[] = [];
	opts.items.forEach((item, idx) => {
		const ref = `cite_${idx}`;
		refs.push(ref);
		lines.push(
			`${ref} = CitationImportItem(${lit(item.title)}, ${lit(item.identifier)}, ${lit(item.authors ?? "")}, ${lit(item.year ?? "")}, ${lit(item.note ?? "")}, ${Boolean(item.imported)}, false, ${lit(opts.importLabel ?? "Import")}, ${lit(opts.importedLabel ?? "Imported")})`,
		);
	});
	lines.push(
		`root = ResearchCard(${lit(opts.title)}, ${lit(opts.subtitle ?? "")}, [${refs.join(", ")}], ${lit(opts.badge ?? "OpenUI")}, ${lit(opts.sourceToggleLabel ?? "")})`,
	);
	return lines.join("\n");
}
