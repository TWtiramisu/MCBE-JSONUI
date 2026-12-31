import { ActionFormData } from "@minecraft/server-ui";
import * as func from "./functions";
import { shopItemsDict } from "./shopItemsDict";

// 啟動時一次性預先解析分類與商品清單（避免每次開啟重掃物件與重算價格縮寫）
const SHOP_CATEGORIES = func.getItemObject(shopItemsDict).map((category) => ({
    raw: category,
    title: category.title,
    texture: category.texture,
    isRare: category === shopItemsDict.rares,
    items: func.getItemObject(category).map((item) => ({
        item,
        // 前 8 bytes 為純 ASCII 靠右補齊價格（確保 JSON UI %.8s 切出純英文像素字體），後接品名給 hover 預覽
        priceLabel: item.name === '佔位符'
            ? ''
            : `${func.formatPrice(item.price).slice(0, 8).padStart(8, ' ')}§f${item.name}`,
        texture: item.name === '佔位符' ? '' : item.texture
    }))
}));

// ActionFormData 實例快取（相同分類、餘額與返回狀態時直接重用，避免重複組裝按鈕）
const MAX_FORM_CACHE_SIZE = 32;
const shopFormCache = new Map();

function getCachedShopForm(activeIdx, money, hasBack) {
    const cacheKey = `${activeIdx}|${money}|${hasBack ? 1 : 0}`;
    const cached = shopFormCache.get(cacheKey);
    if (cached) return cached;

    const activeCategory = SHOP_CATEGORIES[activeIdx];
    const shopForm = new ActionFormData()
        .title(`§@UI商場`)
        .body(`§r餘額 §g$${money} §8| §r分類 §f${activeCategory.title} §8| §7點擊圖示購買`);

    // 1. 當前分類商品（保證右側 7 格網格從 index 0 緊密對齊）
    for (let i = 0; i < activeCategory.items.length; i++) {
        const entry = activeCategory.items[i];
        shopForm.button(entry.priceLabel, entry.texture);
    }

    // 2. 所有分類（左側 stack_panel 只顯示帶 SHOP_CAT_PREFIX 的項目，並高亮當前分類）
    for (let i = 0; i < SHOP_CATEGORIES.length; i++) {
        const cat = SHOP_CATEGORIES[i];
        const prefix = i === activeIdx ? func.SHOP_CAT_ACTIVE_PREFIX : func.SHOP_CAT_PREFIX;
        shopForm.button(`${prefix}${cat.title}`, cat.texture);
    }

    // 3. 返回上一頁標記按鈕（顯示於右上角 ↩）
    if (hasBack) {
        shopForm.button(func.BACK_BUTTON_TEXT, '');
    }

    if (shopFormCache.size >= MAX_FORM_CACHE_SIZE) {
        const oldestKey = shopFormCache.keys().next().value;
        shopFormCache.delete(oldestKey);
    }
    shopFormCache.set(cacheKey, shopForm);
    return shopForm;
}

// shopForm | 雙欄 UI 商場（左側分類清單 + 右側 7 格商品網格）
export function open_shopForm(player, onBack, categoryIndex = 0) {
    if (SHOP_CATEGORIES.length === 0) return;

    const activeIdx = (categoryIndex >= 0 && categoryIndex < SHOP_CATEGORIES.length) ? categoryIndex : 0;
    const activeCategory = SHOP_CATEGORIES[activeIdx];
    const itemCount = activeCategory.items.length;
    const money = func.getPlayerScore(player, 'money');
    const hasBack = typeof onBack === 'function';

    const shopForm = getCachedShopForm(activeIdx, money, hasBack);
    const backIndex = itemCount + SHOP_CATEGORIES.length;

    shopForm.show(player).then(r => {
        if (r.canceled) return;

        if (hasBack && r.selection === backIndex) {
            onBack();
            return;
        }

        // 點擊左側分類 → 切換分類並重開雙欄商店
        if (r.selection >= itemCount) {
            const newCategoryIndex = r.selection - itemCount;
            open_shopForm(player, onBack, newCategoryIndex);
            return;
        }

        // 點擊右側商品
        const entry = activeCategory.items[r.selection];
        if (!entry) return;
        const selected = entry.item;

        if (selected.name === '佔位符') {
            player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
            player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §r您無法購買 §7佔位符\n§c[!] §7這只是分隔商品類別的按鈕..."}]}`);
            open_shopForm(player, onBack, activeIdx);
        } else if (activeCategory.isRare || selected.singleOnly) {
            func.returnWhatPlayerBought(player, selected, 1, activeIdx, onBack, true);
        } else {
            func.whatPlayerBought(player, selected, activeIdx, onBack);
        }
    }).catch(e => {
        console.error(e, e.stack);
    });
}
