import { ActionFormData } from "@minecraft/server-ui";
import * as func from "./functions";
import { shopItemsDict } from "./shopItemsDict";

// shopForm | 商場主選單
export function open_shopForm(player, onBack) {
    const money = func.getPlayerScore(player, 'money');
    const shopForm = new ActionFormData()
        .title(`§@UI商場-主選單`)
        .body(`§r持有金錢 §g$${money}`);
    const objList = func.getItemObject(shopItemsDict);
    objList.forEach((category) => {
        const itemCount = func.getItemObject(category)
            .filter((item) => item.name !== '佔位符').length;
        shopForm.button(`${category.title} §7(${itemCount})`, category.texture);
    });
    if (onBack) {
        shopForm.button(func.BACK_BUTTON_TEXT, '');
    }

    shopForm.show(player).then(r => {
        if (r.canceled) return;
        if (onBack && r.selection === objList.length) {
            onBack();
            return;
        }
        open_seriesShopForm(player, r.selection, onBack);
    }).catch(e => {
        console.error(e, e.stack);
    });
}

// seriesShopForm | 分類商品頁（嚴格維持 7 格一橫排）
export function open_seriesShopForm(player, categoryIndex, onBack) {
    const objList = func.getItemObject(shopItemsDict);
    const category = objList[categoryIndex];
    if (!category) {
        open_shopForm(player, onBack);
        return;
    }

    const money = func.getPlayerScore(player, 'money');
    const shopForm = new ActionFormData()
        .title(`§$UI商場-${category.title}`)
        .body(`§r餘額 §g$${money} §8| §7點擊圖示購買`);
    const subObjList = func.getItemObject(category);
    subObjList.forEach((r) => {
        const priceLabel = r.name === '佔位符' ? '' : `§e${func.formatPrice(r.price)}`;
        shopForm.button(priceLabel, r.texture);
    });
    shopForm.button(func.BACK_BUTTON_TEXT, '');

    shopForm.show(player).then(r => {
        if (r.canceled) return;
        if (r.selection === subObjList.length) {
            open_shopForm(player, onBack);
            return;
        }
        const selected = subObjList[r.selection];
        if (!selected) return;
        if (selected.name === '佔位符') {
            player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
            player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §r您無法購買 §7佔位符\n§c[!] §7這只是分隔商品類別的按鈕..."}]}`);
            open_seriesShopForm(player, categoryIndex, onBack);
        } else if (category === shopItemsDict.rares || selected.singleOnly) {
            func.returnWhatPlayerBought(player, selected, 1, categoryIndex, onBack, true);
        } else {
            func.whatPlayerBought(player, selected, categoryIndex, onBack);
        }
    }).catch(e => {
        console.error(e, e.stack);
    });
}
