import { Page } from "@playwright/test";

export async function scrapeVisibleData(page: Page): Promise<unknown> {
  return page.evaluate(`(() => {
    function clean(value) {
      return (value ?? "").replace(/\s+/g, " ").trim();
    }

    const tables = Array.from(document.querySelectorAll("table")).map((table, tableIndex) => {
      const headers = Array.from(table.querySelectorAll("thead th")).map((cell) => clean(cell.textContent));
      const rows = Array.from(table.querySelectorAll("tbody tr")).map((row) =>
        Array.from(row.querySelectorAll("th,td")).map((cell) => clean(cell.textContent))
      );
      return { tableIndex, headers, rows };
    });

    const gridTables = Array.from(document.querySelectorAll('[role="table"], [role="grid"]')).map((table, tableIndex) => {
      const rows = Array.from(table.querySelectorAll('[role="row"]')).map((row) =>
        Array.from(row.querySelectorAll('[role="columnheader"], [role="cell"], [role="gridcell"]')).map((cell) =>
          clean(cell.textContent)
        )
      );
      return { tableIndex, rows };
    });

    const metrics = Array.from(document.querySelectorAll("main *, [data-testid]"))
      .map((element) => clean(element.textContent))
      .filter((text) => text.length > 0 && text.length < 180)
      .slice(0, 600);

    return {
      url: location.href,
      title: document.title,
      capturedAt: new Date().toISOString(),
      tables,
      gridTables,
      visibleTextSample: Array.from(new Set(metrics))
    };
  })()`);
}
