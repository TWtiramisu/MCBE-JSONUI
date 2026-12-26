import { system, world } from "@minecraft/server";
import { ActionFormData, MessageFormData, ModalFormData } from "@minecraft/server-ui";
import * as shop from "./shop";

// 獨立返回上一頁按鈕標記（對應 server_form.json 的 ui_back_button_item）
export const BACK_BUTTON_TEXT = '§<back>';
// 雙欄商場左側分類標記（對應 server_form.json 的 shop_split_category_item）
export const SHOP_CAT_PREFIX = '§<cat>';
export const SHOP_CAT_ACTIVE_PREFIX = '§<cat>§<act>';

// 玩家擁有可裝配頭像
export const PREFIX_allAvatars = 'hs:avatar:';
export const PREFIX_SLICE_allAvatars = PREFIX_allAvatars.length;
// 玩家正在裝配的頭像
export const PREFIX_inUseAvatar = 'hs:inUse:avatar:';
export const PREFIX_SLICE_inUseAvatar = PREFIX_inUseAvatar.length;
// 頭像名字 -> {id: name}
export const AvatarName = {
    personal_tiramisu: '米蘇個人頭像',
    personal_meng: '夢個人頭像',
    personal_blueb: '藍個人頭像',
    personal_fengnai: '楓奈個人頭像',
    axolotl_blue: '藍色蠑螈',
    axolotl_gold: '黃色蠑螈',
    axolotl_pink: '粉色蠑螈',
    axolotl_purple: '紫色蠑螈',
    fox: '狐狸',
    fox_snow: '雪狐',
};

// 定義家園座標
export const homePos = {
    numberOfHomesInARow: 25,
    distanceBetweenHomes: 100,

    // 0號家園生成基準點
    build_x: 1000,
    build_y: -64,
    build_z: 1000,

    // 0號家園傳送基準點
    teleport_x: 1012,
    teleport_y: 75,
    teleport_z: 1012,

    // 0號家園首次傳送使家園加載基準點
    firstLoading_x: 1032,
    firstLoading_y: 90,
    firstLoading_z: 1032
};

// 獲取在線玩家列表（依名稱排序）
export function getOnlinePlayersList() {
    const players = Array.from(world.getPlayers()).sort((a, b) =>
        a.name.localeCompare(b.name)
    );
    return players.map((p) => ({
        name: p.name,
        avatar: getPlayerInUseAvatar(p)
    }));
}

// 安全獲取指定玩家的指定記分板分數（找不到目標或尚未初始化時回傳 0）
export function getPlayerScore(player, objective) {
    try {
        const scoreObjective = world.scoreboard.getObjective(objective);
        if (!scoreObjective) return 0;
        const score = scoreObjective.getScore(player);
        return typeof score === "number" ? score : 0;
    } catch {
        return 0;
    }
}

// 獲取商場物件
export function getItemObject(objective) {
    const objItemsNameList = [];
    for (const key in objective) {
        if (key !== 'title' && key !== 'texture') {
            objItemsNameList.push(objective[key]);
        }
    }
    return objItemsNameList;
}

// 格式化商場商品單價（$8、$1k、$3.5k 等）
export function formatPrice(price) {
    if (price == null || isNaN(price)) return '$0';
    if (price >= 1000000) {
        return `$${Number((price / 1000000).toFixed(1))}M`;
    }
    if (price >= 1000) {
        return `$${Number((price / 1000).toFixed(1))}k`;
    }
    return `$${price}`;
}

// 快捷購買檔位
const QUICK_BUY_QUANTITIES = [1, 10, 32, 64, 128];
const MAX_CUSTOM_BUY_COUNT = 32767;

// 執行購買扣款與發放物品（回傳是否成功）
function executePurchase(player, itemObj, buyCount) {
    const currentMoney = getPlayerScore(player, 'money');
    const totalCost = itemObj.price * buyCount;
    if (currentMoney < totalCost) {
        player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
        player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §r餘額不足，無法購買 §7${itemObj.name} * ${buyCount} §r(需要 §g$${totalCost}§r) !"}]}`);
        return false;
    }
    player.runCommand(`scoreboard players remove @s money ${totalCost}`);
    player.runCommand(`give @s ${itemObj.id} ${buyCount}`);
    player.runCommand(`tellraw @s {"rawtext":[{"text":"§3>> §r您購買了 §7${itemObj.name} * ${buyCount}§r，剩餘 §g$${currentMoney - totalCost} §r!"}]}`);
    player.runCommand(`playsound random.levelup @s ~~~ 1 3`);
    return true;
}

export function whatPlayerBought(player, itemObj, categoryIndex, onBack) {
    const playerHaveMoney = getPlayerScore(player, 'money');
    const buyForm = new ActionFormData()
        .title(`§=購買`)
        .body(`§f${itemObj.name} §7${itemObj.id}\n§r單價 §g$${itemObj.price} §8| §r持有 §g$${playerHaveMoney}`);

    QUICK_BUY_QUANTITIES.forEach((qty) => {
        const totalCost = itemObj.price * qty;
        const priceColor = playerHaveMoney >= totalCost ? '§e' : '§c';
        buyForm.button(`§f×${qty}\n${priceColor}$${totalCost}`, itemObj.texture);
    });

    buyForm.button(`§f自訂數量\n§7自由輸入`, 'textures/ui/icon_sign');
    buyForm.button(BACK_BUTTON_TEXT, '');

    const goBackToCategory = () => {
        if (categoryIndex !== undefined) {
            shop.open_seriesShopForm(player, categoryIndex, onBack);
        } else {
            shop.open_shopForm(player, onBack);
        }
    };

    buyForm.show(player).then(r => {
        if (r.canceled) return;

        if (r.selection === QUICK_BUY_QUANTITIES.length + 1) {
            goBackToCategory();
            return;
        }

        if (r.selection === QUICK_BUY_QUANTITIES.length) {
            openCustomBuyCountForm(player, itemObj, categoryIndex, onBack);
            return;
        }

        const chosenQty = QUICK_BUY_QUANTITIES[r.selection];
        if (chosenQty !== undefined) {
            executePurchase(player, itemObj, chosenQty);
            system.run(() => whatPlayerBought(player, itemObj, categoryIndex, onBack));
        }
    }).catch(e => {
        console.error(e, e.stack);
    });
}

// 自訂購買數量（暗黑風格 ModalFormData）
function openCustomBuyCountForm(player, itemObj, categoryIndex, onBack) {
    const playerHaveMoney = getPlayerScore(player, 'money');
    const customForm = new ModalFormData()
        .title(`§=自訂數量`)
        .textField(
            `§f${itemObj.name} §7${itemObj.id}\n§r單價 §g$${itemObj.price} §8| §r持有 §g$${playerHaveMoney}`,
            `請輸入購買數量（1 ~ ${MAX_CUSTOM_BUY_COUNT}）`
        );

    customForm.show(player).then(r => {
        if (r.canceled) {
            whatPlayerBought(player, itemObj, categoryIndex, onBack);
            return;
        }

        const rawInput = String(r.formValues?.[0] ?? '').trim();
        const buyCount = rawInput === '' ? NaN : Number(rawInput);

        if (isNaN(buyCount) || !Number.isInteger(buyCount) || buyCount < 1 || buyCount > MAX_CUSTOM_BUY_COUNT) {
            player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
            player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §7請輸入 1 ~ ${MAX_CUSTOM_BUY_COUNT} 之間的整數數量"}]}`);
            openCustomBuyCountForm(player, itemObj, categoryIndex, onBack);
            return;
        }

        returnWhatPlayerBought(player, itemObj, buyCount, categoryIndex, onBack);
    }).catch(e => {
        console.error(e, e.stack);
    });
}

// 回傳玩家於商場欲購買的物品整合資訊（暗黑確認頁 §~）
export function returnWhatPlayerBought(player, itemObj, buyCount, categoryIndex, onBack, isSingleOnly = false) {
    const playerHaveMoney = getPlayerScore(player, 'money');
    const playerTotalCost = itemObj.price * buyCount;
    const canAfford = playerHaveMoney >= playerTotalCost;
    const whatPlayerBoughtForm = new ActionFormData()
        .title(`§~確認購買`);

    if (canAfford) {
        whatPlayerBoughtForm
            .body(
                `§f${itemObj.name} §7× ${buyCount}\n§r總計 §a$${playerTotalCost} §8| §r餘額 §g$${playerHaveMoney} §7→ §g$${playerHaveMoney - playerTotalCost}`
            )
            .button(`確認購買`, 'textures/ui/confirm')
            .button(BACK_BUTTON_TEXT, '');
    } else {
        whatPlayerBoughtForm
            .body(
                `§f${itemObj.name} §7× ${buyCount}\n§r總計 §c$${playerTotalCost} §8| §c餘額不足 §7($${playerHaveMoney})`
            )
            .button(`返回上一頁`, 'textures/ui/icon_import')
            .button(BACK_BUTTON_TEXT, '');
    }

    const goBack = () => {
        if (isSingleOnly) {
            if (categoryIndex !== undefined) {
                shop.open_seriesShopForm(player, categoryIndex, onBack);
            } else {
                shop.open_shopForm(player, onBack);
            }
        } else {
            whatPlayerBought(player, itemObj, categoryIndex, onBack);
        }
    };

    whatPlayerBoughtForm.show(player).then(r => {
        if (r.canceled) return;

        if (r.selection === 1) {
            goBack();
            return;
        }

        if (canAfford) {
            if (r.selection === 0) {
                executePurchase(player, itemObj, buyCount);
            }
        } else {
            if (r.selection === 0) {
                goBack();
            }
        }
    }).catch(e => {
        console.error(e, e.stack);
    });
}

// 回家
export function backHome(player) {
    const playerHomeNumber = getPlayerScore(player, 'home');
    if (playerHomeNumber <= 0) {
        player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
        player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §r您尚未擁有家園"}]}`);
    } else {
        player.teleport({
            // x: 0號家園傳送基準點 + 玩家家園編號除以一排家園的數量之餘數(row座標) * 家園間距
            x: homePos.teleport_x + (playerHomeNumber % homePos.numberOfHomesInARow) * homePos.distanceBetweenHomes,
            y: homePos.teleport_y,
            // z: 0號家園傳送基準點 + 玩家家園編號除以一排家園的數量之商數(column座標) * 家園間距
            z: homePos.teleport_z + parseInt(playerHomeNumber / homePos.numberOfHomesInARow) * homePos.distanceBetweenHomes
        });
    }
}

// 創建家園
export function createHome(player) {
    const playerHomeNumber = getPlayerScore(player, 'home');

    if (playerHomeNumber <= 0 && !(player.hasTag('passNewbieTasks'))) {
        player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
        player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §r您尚未通過新手任務"}]}`);
    } else {
        player.runCommand(`scoreboard players add totalHome test 1`);
        player.runCommand(`scoreboard players operation @s home = totalHome test`);

        // 這邊+1是因為沒辦法及時讀取到(上面)更改的數據
        const newHomeNumber = getPlayerScore('totalHome', 'test') + 1;

        player.runCommand(`effect @s slow_falling 5 1 true`);

        player.teleport({
            x: homePos.firstLoading_x + (newHomeNumber % homePos.numberOfHomesInARow) * homePos.distanceBetweenHomes,
            y: homePos.firstLoading_y,
            z: homePos.firstLoading_z + parseInt(newHomeNumber / homePos.numberOfHomesInARow) * homePos.distanceBetweenHomes
        });
        const x = homePos.build_x + (newHomeNumber % homePos.numberOfHomesInARow) * homePos.distanceBetweenHomes;
        const y = homePos.build_y;
        const z = homePos.build_z + parseInt(newHomeNumber / homePos.numberOfHomesInARow) * homePos.distanceBetweenHomes;

        try {
            player.runCommand(`structure load home ${x} ${y} ${z}`);
        } catch (error) {
            player.runCommand(`say §cHave an ERROR when §7${player.name} §cspawn Home: §4${error}`);
        }
    }
}

// 回傳玩家資料整合
export function playerInformation(player, targetName, onBack) {
    const target = Array.from(world.getPlayers()).find((p) => p.name === targetName);
    if (!target) {
        player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §7找不到玩家 ${targetName}"}]}`);
        return;
    }

    const homeNumber = getPlayerScore(target, 'home');
    const homePosition = homeNumber > 0
        ? `(${homeNumber % homePos.numberOfHomesInARow} , ${parseInt(homeNumber / homePos.numberOfHomesInARow)})`
        : `尚未擁有`;
    const haveMoney = getPlayerScore(target, 'money');
    const playTime = `${getPlayerScore(target, 'playHr')}小時${getPlayerScore(target, 'playMin')}分鐘`;

    const playerInfoForm = new ActionFormData()
        .title(`§*個人資料`)
        .body(
            `§r名稱 §f${targetName}\n` +
            `§r家園 §b${homePosition}\n` +
            `§r金錢 §g$${haveMoney}\n` +
            `§r遊玩時長 §a${playTime}`
        )
        .button(`確認`, `textures/ui/confirm`);

    if (typeof onBack === "function") {
        playerInfoForm.button(BACK_BUTTON_TEXT, ``);
    }

    playerInfoForm.show(player).then(r => {
        if (r.canceled) return;
        if (r.selection === 1 && typeof onBack === "function") {
            onBack();
        }
    }).catch(e => {
        console.error(e, e.stack);
    });
}

// 獲取指定玩家正在使用的頭像(return path of avatar image)
export function getPlayerInUseAvatar(player) {
    const playerInUseAvatar = player.getTags()
        .filter(tag => tag.startsWith(PREFIX_inUseAvatar))
        .map(title => title.slice(PREFIX_SLICE_inUseAvatar));

    if (playerInUseAvatar[0] === undefined) {
        // 預設頭像
        return 'textures/ui/icon_deals';
    } else {
        // 自訂頭像
        return `font/avatars/${playerInUseAvatar[0]}`;
    }
}

// 獲取指定玩家所有可使用的頭像(return obj)
export function getPlayerAllAvatars(player) {
    const playerAllAvatars = player.getTags()
        .filter(tag => tag.startsWith(PREFIX_allAvatars))
        .map(title => title.slice(PREFIX_SLICE_allAvatars));

    const playerAllAvatarsList = [{
        name: '預設頭像',
        id: null,
        path: 'textures/ui/icon_deals'
    }];

    playerAllAvatars.forEach((r) =>
        playerAllAvatarsList.push({
            name: AvatarName[r] ?? r,
            id: r,
            path: `font/avatars/${r}`
        })
    );
    return playerAllAvatarsList;
}
