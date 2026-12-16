import { Renderer } from "@openuidev/react-lang";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { errorText } from "@/lib/core/error";
import { notifyError } from "@/lib/core/notify";
import { lookupSubmit } from "@/lib/paper/import-actions";
import { currentLookupParentDir } from "@/lib/paper/library-actions";
import {
	litthreadOpenUiLibrary,
	OpenUiImportStateContext,
} from "./openui-library";

export type OpenUiBlockAction = {
	type?: string;
	params?: Record<string, unknown>;
};

export async function dispatchOpenUiCitationImport(
	identifier: string,
	onImported: (id: string) => void,
): Promise<void> {
	await lookupSubmit([identifier], {
		parentDir: currentLookupParentDir(),
		onComplete: () => {
			onImported(identifier);
		},
	});
}

export type OpenUiBlockProps = {
	code: string;
	onImportCitation?: (identifier: string) => Promise<void>;
	onSelectEvidence?: (detail: {
		claim: string;
		quote: string;
		sourcePath: string;
		stance: string;
	}) => void;
};

/**
 * Renders ```openui / ```openui-lang fenced blocks inside agent Markdown
 * responses and wires interactive actions (citation import, evidence pinning)
 * directly to LitThread's `src/lib` adapters.
 */
export function OpenUiBlock({
	code,
	onImportCitation,
	onSelectEvidence,
}: OpenUiBlockProps) {
	const { t } = useTranslation("aiElements");
	const [showSource, setShowSource] = useState(false);
	const [importedIds, setImportedIds] = useState<string[]>([]);
	const [importingId, setImportingId] = useState<string | null>(null);
	const [selectedEvidence, setSelectedEvidence] = useState<string | null>(null);

	const importState = useMemo(
		() => ({ importedIds, importingId }),
		[importedIds, importingId],
	);

	const handleAction = useCallback(
		async (event: OpenUiBlockAction) => {
			if (event.type === "toggle_source") {
				setShowSource((prev) => !prev);
				return;
			}
			if (event.type === "import_citation") {
				const identifier = event.params?.identifier;
				if (typeof identifier !== "string" || !identifier.trim()) return;
				setImportingId(identifier);
				try {
					const markImported = (id: string) => {
						setImportedIds((prev) =>
							prev.includes(id) ? prev : [...prev, id],
						);
					};
					if (onImportCitation) {
						await onImportCitation(identifier);
						markImported(identifier);
					} else {
						await dispatchOpenUiCitationImport(identifier, markImported);
					}
				} catch (error) {
					notifyError(t("openui.importFailed"), {
						description: errorText(error),
					});
				} finally {
					setImportingId((prev) => (prev === identifier ? null : prev));
				}
				return;
			}
			if (event.type === "select_evidence") {
				const claim =
					typeof event.params?.claim === "string" ? event.params.claim : "";
				const quote =
					typeof event.params?.quote === "string" ? event.params.quote : "";
				const sourcePath =
					typeof event.params?.sourcePath === "string"
						? event.params.sourcePath
						: "";
				const stance =
					typeof event.params?.stance === "string"
						? event.params.stance
						: "supports";
				setSelectedEvidence(
					sourcePath ? `${claim} (${sourcePath})` : claim || null,
				);
				onSelectEvidence?.({ claim, quote, sourcePath, stance });
			}
		},
		[onImportCitation, onSelectEvidence, t],
	);

	return (
		<div className="my-3" data-openui-block="true">
			<div className="mb-1 flex items-center justify-end gap-2">
				<button
					type="button"
					className="text-[11px] text-muted-foreground hover:text-foreground"
					onClick={() => setShowSource((prev) => !prev)}
				>
					{showSource ? t("openui.hideSource") : t("openui.viewSource")}
				</button>
			</div>
			<OpenUiImportStateContext.Provider value={importState}>
				<Renderer
					response={code}
					library={litthreadOpenUiLibrary}
					isStreaming={false}
					onAction={(event) => void handleAction(event)}
				/>
			</OpenUiImportStateContext.Provider>
			{selectedEvidence ? (
				<div className="mt-2 rounded-md border border-border/70 bg-muted/30 px-2.5 py-1.5 text-xs text-muted-foreground">
					{t("openui.selectedEvidence", { detail: selectedEvidence })}
				</div>
			) : null}
			{showSource ? (
				<pre className="mt-2 max-w-full overflow-x-auto whitespace-pre-wrap break-words rounded-md border border-border/70 bg-muted/30 p-2.5 font-mono text-xs text-foreground">
					{code}
				</pre>
			) : null}
		</div>
	);
}
