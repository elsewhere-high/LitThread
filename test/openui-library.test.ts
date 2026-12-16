import { createParser } from "@openuidev/react-lang";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const lookupSubmitMock = vi.hoisted(() => vi.fn());
const currentLookupParentDirMock = vi.hoisted(() => vi.fn(() => "papers/nlp"));

vi.mock("react-i18next", () => ({
	useTranslation: () => ({
		t: (key: string) => key,
	}),
}));

vi.mock("@/lib/paper/import-actions", () => ({
	lookupSubmit: lookupSubmitMock,
}));

vi.mock("@/lib/paper/library-actions", () => ({
	currentLookupParentDir: currentLookupParentDirMock,
}));

vi.mock("@/lib/core/notify", () => ({
	notifyError: vi.fn(),
}));

import {
	dispatchOpenUiCitationImport,
	OpenUiBlock,
} from "@/components/agent/openui-block";
import {
	compileCitationsToOpenUI,
	litthreadOpenUiLibrary,
} from "@/components/agent/openui-library";

describe("LitThread @openuidev/react-lang integration", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("compiles citation candidates into zero-error OpenUI Lang", () => {
		const program = compileCitationsToOpenUI({
			title: "Recommended Citations",
			subtitle: "Click to import into the vault",
			items: [
				{
					title: "Attention Is All You Need",
					identifier: "arXiv:1706.03762",
					authors: "Vaswani et al.",
					year: "2017",
					note: "Introduces scaled dot-product attention",
				},
			],
		});

		const parser = createParser(
			litthreadOpenUiLibrary.toJSONSchema(),
			litthreadOpenUiLibrary.root,
		);
		const parsed = parser.parse(program);
		expect(parsed.meta.errors).toEqual([]);
		expect(parsed.root).not.toBeNull();
	});

	it("renders ResearchCard and CitationImportItem via OpenUI Renderer", () => {
		const program = compileCitationsToOpenUI({
			title: "Related Papers",
			items: [
				{
					title: "Retrieval-Augmented Generation",
					identifier: "10.5555/3495724.3496517",
					authors: "Lewis et al.",
					year: "2020",
				},
			],
		});

		const html = renderToStaticMarkup(
			createElement(OpenUiBlock, { code: program }),
		);
		expect(html).toContain('data-openui-research-card="true"');
		expect(html).toContain("Retrieval-Augmented Generation");
		expect(html).toContain("10.5555/3495724.3496517");
		expect(html).toContain("Import");
	});

	it("dispatches citation import through lookupSubmit into the current library dir", async () => {
		lookupSubmitMock.mockImplementation(
			async (
				_identifiers: string[],
				opts: { parentDir?: string; onComplete?: () => void },
			) => {
				opts.onComplete?.();
			},
		);

		const onImported = vi.fn();
		await dispatchOpenUiCitationImport("arXiv:1706.03762", onImported);

		expect(currentLookupParentDirMock).toHaveBeenCalledTimes(1);
		expect(lookupSubmitMock).toHaveBeenCalledWith(
			["arXiv:1706.03762"],
			expect.objectContaining({ parentDir: "papers/nlp" }),
		);
		expect(onImported).toHaveBeenCalledWith("arXiv:1706.03762");
	});
});
