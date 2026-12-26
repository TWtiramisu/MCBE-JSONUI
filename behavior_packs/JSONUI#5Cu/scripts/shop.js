import { ActionFormData } from "@minecraft/server-ui";
import * as func from "./functions";
import { shopItemsDict } from "./shopItemsDict";

// shopForm | 雙欄 UI 商場（左側分類清單 + 右側 7 格商品網格）
export function open_shopForm(player, onBack, categoryIndex = 0) {
    const categories = func.getItemObject(shopItemsDict);
    if (categories.length === 0) return;

    const activeIdx = (categoryIndex >= 0 && categoryIndex < categories.length) ? categoryIndex : 0;
    const activeCategory = categories[activeIdx];
    const subObjList = func.getItemObject(activeCategory);
    const money = func.getPlayerScore(player, 'money');

    const shopForm = new ActionFormData()
        .title(`§@UI商場`)
        .body(`§r餘額 §g$${money} §8| §r分類 §f${activeCategory.title} §8| §7點擊圖示購買`);

    // 1. 先放當前分類的商品（保證右側 7 格網格從 index 0 緊密對齊，不留開頭空白）
    subObjList.forEach((r) => {
        const priceLabel = r.name === '佔位符' ? '' : `§e${func.formatPrice(r.price)}`;
        shopForm.button(priceLabel, r.texture);
    });

    // 2. 再放所有分類（左側 stack_panel 只顯示帶 SHOP_CAT_PREFIX 的項目，並高亮當前分類）
    categories.forEach((cat, idx) => {
        const prefix = idx === activeIdx ? func.SHOP_CAT_ACTIVE_PREFIX : func.SHOP_CAT_PREFIX;
        shopForm.button(`${prefix}${cat.title}`, cat.texture);
    });

    // 3. 最後放返回上一頁標記按鈕（顯示於右上角 ↩）
    const backIndex = subObjList.length + categories.length;
    if (onBack) {
        shopForm.button(func.BACK_BUTTON_TEXT, '');
    }

    shopForm.show(player).then(r => {
        if (r.canceled) return;

        if (onBack && r.selection === backIndex) {
            onBack();
            return;
        }

        // 點擊左側分類 → 切換分類並重開雙欄商店
        if (r.selection >= subObjList.length) {
            const newCategoryIndex = r.selection - subObjList.length;
            open_shopForm(player, onBack, newCategoryIndex);
            return;
        }

        // 點擊右側商品
        const selected = subObjList[r.selection];
        if (!selected) return;
        if (selected.name === '佔位符') {
            player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
            player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §r您無法購買 §7佔位符\n§c[!] §7這只是分隔商品類別的按鈕..."}]}`);
            open_shopForm(player, onBack, activeIdx);
        } else if (activeCategory === shopItemsDict.rares || selected.singleOnly) {
            func.returnWhatPlayerBought(player, selected, 1, activeIdx, onBack, true);
        } else {
            func.whatPlayerBought(player, selected, activeIdx, onBack);
        }
    }).catch(e => {
        console.error(e, e.stack);
    });
}

// 相容舊呼叫介面：直接開啟雙欄商場並定位至指定分類
export function open_seriesShopForm(player, categoryIndex, onBack) {
    open_shopForm(player, onBack, categoryIndex);
}
