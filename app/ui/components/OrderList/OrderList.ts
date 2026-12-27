import type { Locator } from "@playwright/test";
import { BaseComponent } from "../BaseComponent";
import { OrderListLocators } from "./OrderListLocators";

/** The admin's numbered list of chapters or exercises with buttons that move an item. */
export class OrderList extends BaseComponent {
    readonly locators: OrderListLocators = new OrderListLocators(this.root);

    upButton(title: string): Locator {
        return this.moveButton(`↑ ${title}`);
    }

    downButton(title: string): Locator {
        return this.moveButton(`↓ ${title}`);
    }

    /** Only clicks: check the new order before the next move. */
    async moveUp(title: string): Promise<void> {
        await this.upButton(title).click();
    }

    /** Only clicks: check the new order before the next move. */
    async moveDown(title: string): Promise<void> {
        await this.downButton(title).click();
    }

    private moveButton(name: string): Locator {
        return this.root.getByRole("button", { name, exact: true });
    }
}
