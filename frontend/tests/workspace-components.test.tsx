import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import { JSDOM } from "jsdom";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { DataTable } from "../src/shared/ui/data-table";
import { Panel } from "../src/shared/ui/panel";

const dom = new JSDOM("<!doctype html><html lang='fa' dir='rtl'><body></body></html>");
before(() => {
  Object.assign(globalThis, { window: dom.window, document: dom.window.document });
});
afterEach(cleanup);
after(() => dom.window.close());

test("table preserves the existing empty state", () => {
  const view = render(<DataTable rows={[]} columns={[["status", "وضعیت"]]}/>);
  assert.ok(within(view.container).getByText("موردی برای نمایش وجود ندارد."));
  assert.equal(within(view.container).queryByRole("table"), null);
});

test("panel renders localized status and preserves row actions", () => {
  let selected: unknown;
  const view = render(<Panel title="سفارش‌ها"><DataTable rows={[{ id: 5, status: "paid" }]} columns={[["status", "وضعیت"]]}
    actions={row => <button onClick={() => { selected = row.id; }}>جزئیات</button>}/></Panel>);
  const content = within(view.container);
  assert.ok(content.getByRole("heading", { name: "سفارش‌ها" }));
  assert.ok(content.getByRole("cell", { name: "پرداخت‌شده" }));
  fireEvent.click(content.getByRole("button", { name: "جزئیات" }));
  assert.equal(selected, 5);
});
