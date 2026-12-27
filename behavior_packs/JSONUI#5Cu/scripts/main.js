import { world } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import * as func from "./functions";
import * as form from "./forms";
import * as shop from "./shop";

// 設定右鍵打開form的物品
world.afterEvents.itemUse.subscribe((event) => {
    const { source, itemStack } = event;
    switch (itemStack.typeId) {
        case "minecraft:compass":
            open_adminForm(source);
            break;

        case "minecraft:clock":
            open_mainForm(source);
            break;

        case "minecraft:diamond":
            open_testForm(source);
            break;
    }
});

function open_adminForm(player) {
    form.adminForm.show(player).then(r => {
        if (r.canceled) return;

        switch (r.selection) {
            case 0:
                shop.open_shopForm(player, () => open_adminForm(player));
                break;

            case 1:
                player.runCommand(`say ${player.getTags()}`);
                break;

            case 2:
                form.iconForm.show(player);
                break;

            case 3:
                form.testingForm.show(player);
                break;

            default:
        }
    }).catch(e => {
        console.error(e, e.stack);
    });
}

// mainForm | 主要選單
function open_mainForm(player) {
    const onlineCount = func.getOnlinePlayersList().length;
    const money = func.getPlayerScore(player, 'money');
    const playerHomeNumber = func.getPlayerScore(player, 'home');

    const mainForm = new ActionFormData()
        .title(`§^快捷選單`)
        .body(`§r持有金錢 §g$${money} §8| §r在線玩家 §a${onlineCount} §r人`);

    const actions = [];

    if (playerHomeNumber <= 0) {
        mainForm.button(`創建家園`, `font/ui/home`);
        actions.push(() => func.createHome(player));
    }

    mainForm.button(`在線玩家 (${onlineCount})`, `font/ui/onlineplayers`);
    actions.push(() => open_onlinePlayersForm(player));

    mainForm.button(`移動至區域`, `textures/ui/realmsIcon`);
    actions.push(() => open_regionForm(player));

    mainForm.button(`UI商場`, `font/ui/shop`);
    actions.push(() => shop.open_shopForm(player, () => open_mainForm(player)));

    mainForm.button(`個人資料`, `textures/ui/icon_sign`);
    actions.push(() => func.playerInformation(player, player.name, () => open_mainForm(player)));

    mainForm.show(player).then(r => {
        if (r.canceled) return;
        const action = actions[r.selection];
        if (action) action();
    }).catch(e => {
        console.error(e, e.stack);
    });
}

// mainForm | 在線玩家列表
function open_onlinePlayersForm(player, bodyText) {
    const playersList = func.getOnlinePlayersList();
    const resolvedBody = bodyText ?? `目前有 §a${playersList.length} §r位玩家在線上`;

    const playersListForm = new ActionFormData()
        .title(`§!在線玩家`)
        .body(resolvedBody);

    playersList.forEach((p) => {
        const label = p.name === player.name ? `${p.name} §7(你)` : p.name;
        playersListForm.button(label, p.avatar);
    });
    playersListForm.button(func.BACK_BUTTON_TEXT, '');

    playersListForm.show(player).then(r => {
        if (r.canceled) return;

        if (r.selection === playersList.length) {
            open_mainForm(player);
            return;
        }

        const selected = playersList[r.selection];
        if (!selected) return;

        if (player.name === selected.name) {
            func.playerInformation(player, player.name, () => open_onlinePlayersForm(player));
        } else {
            open_playerForm(player, selected.name);
        }
    }).catch(e => {
        console.error(e, e.stack);
    });
}

function open_playerForm(player, targetName) {
    const playerForm = new ActionFormData()
        .title(`§^玩家 ${targetName}`)
        .body(`§7選擇要對 §f${targetName} §7執行的操作`)
        .button(`查看資料`, `textures/ui/icon_sign`)
        .button(`轉帳`, `textures/ui/MCoin`)
        .button(func.BACK_BUTTON_TEXT, ``);

    playerForm.show(player).then(r => {
        if (r.canceled) return;

        switch (r.selection) {
            case 0:
                func.playerInformation(player, targetName, () => open_playerForm(player, targetName));
                break;

            case 1:
                open_payForm(player, targetName);
                break;

            case 2:
                open_onlinePlayersForm(player);
                break;

            default:
        }
    }).catch(e => {
        console.error(e, e.stack);
    });
}

function open_regionForm(player) {
    form.regionForm.show(player).then(r => {
        if (r.canceled) return;

        switch (r.selection) {
            case 0:
                func.backHome(player);
                break;

            case 1:
                player.teleport({ x: 0, y: 6, z: 0 });
                break;

            case 2:
                player.teleport({ x: 45, y: 6, z: 105 });
                break;

            case 3:
                player.teleport({ x: 85, y: 6, z: 20 });
                break;

            case 4:
                open_mainForm(player);
                break;

            default:
        }
    }).catch(e => {
        console.error(e, e.stack);
    });
}

// payForm | 支付選單（暗黑風格）
function open_payForm(player, targetName) {
    const currentMoney = func.getPlayerScore(player, "money");
    const payForm = new ModalFormData()
        .title(`§=轉帳`)
        .textField(
            `§r收款人 §f${targetName}\n§r持有 §g$${currentMoney}`,
            `請輸入轉帳金額（整數，至少 $10）`
        )
        .submitButton(`§f下一步`);

    payForm.show(player).then(r => {
        if (r.canceled) {
            open_playerForm(player, targetName);
            return;
        }

        const rawInput = String(r.formValues?.[0] ?? "").trim();
        const payMoney = rawInput === "" ? NaN : Number(rawInput);

        if (targetName === undefined) {
            player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
            player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §7找不到玩家 ${targetName}"}]}`);
        } else if (isNaN(payMoney) || !Number.isInteger(payMoney)) {
            player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
            player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §7輸入了無效的型態，金額必須為整數"}]}`);
            open_payForm(player, targetName);
        } else if (payMoney < 0) {
            player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
            player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §7輸入了無效的金額，金額不能為負數"}]}`);
            open_payForm(player, targetName);
        } else if (payMoney < 10) {
            player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
            player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §7輸入了過小的金額，金額必須至少為 $10"}]}`);
            open_payForm(player, targetName);
        } else if (func.getPlayerScore(player, "money") < payMoney) {
            player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
            player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §7您持有金額不足以向玩家 ${targetName} 支付 §g$${payMoney}"}]}`);
            open_payForm(player, targetName);
        } else {
            const latestMoney = func.getPlayerScore(player, "money");
            const payConfirmForm = new ActionFormData()
                .title(`§~確認轉帳`)
                .body(
                    `§r收款人 §f${targetName} §8| §r支付 §a$${payMoney} §8| §r餘額 §g$${latestMoney} §7→ §g$${latestMoney - payMoney}`
                )
                .button(`確認支付`, `textures/ui/confirm`)
                .button(func.BACK_BUTTON_TEXT, ``);

            payConfirmForm.show(player).then(confirmRes => {
                if (confirmRes.canceled) return;
                if (confirmRes.selection === 1) {
                    open_payForm(player, targetName);
                    return;
                }
                if (confirmRes.selection !== 0) return;

                const target = Array.from(world.getPlayers()).find((p) => p.name === targetName);
                if (!target) {
                    player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
                    player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §7玩家 ${targetName} 已離線，轉帳取消"}]}`);
                    return;
                }

                const latestSenderMoney = func.getPlayerScore(player, "money");
                if (latestSenderMoney < payMoney) {
                    player.runCommand(`playsound note.bass @s ~~~ 1 0.5`);
                    player.runCommand(`tellraw @s {"rawtext":[{"text":"§c>> §7餘額不足，轉帳取消"}]}`);
                    return;
                }

                const targetMoney = func.getPlayerScore(target, "money");
                player.runCommand(`scoreboard players remove "${player.name}" money ${payMoney}`);
                player.runCommand(`playsound random.levelup "${player.name}" ~~~ 1 3`);
                player.runCommand(`tellraw "${player.name}" {"rawtext":[{"text":"§a>> §7成功向 ${target.name} 支付 §g$${payMoney}§7，餘額 §g$${latestSenderMoney - payMoney}"}]}`);
                player.runCommand(`scoreboard players add "${target.name}" money ${payMoney}`);
                player.runCommand(`playsound random.levelup "${target.name}" ~~~ 1 3`);
                player.runCommand(`tellraw "${target.name}" {"rawtext":[{"text":"§a>> §7${player.name} 向您支付 §g$${payMoney}§7，餘額 §g$${targetMoney + payMoney}"}]}`);
            }).catch(e => {
                console.error(e, e.stack);
            });
        }
    }).catch(e => {
        console.error(e, e.stack);
    });
}

// testForm | 測試選單
function open_testForm(player) {
    const testForm = new ActionFormData()
        .title(`§^測試選單`)
        .body(`§7開發測試與頭像管理`)
        .button(`查看目前頭像`, `textures/ui/icon_sign`)
        .button(`更換頭像`, `textures/ui/icon_deals`);

    testForm.show(player).then(r => {
        if (r.canceled) return;

        switch (r.selection) {
            case 0:
                player.runCommand(`tellraw @s {"rawtext":[{"text":"§3>> §7目前頭像路徑: §f${func.getPlayerInUseAvatar(player)}"}]}`);
                break;

            case 1: {
                const playerAllAvatarsList = func.getPlayerAllAvatars(player);
                const currentTags = player.getTags().filter(tag => tag.startsWith(func.PREFIX_inUseAvatar));
                const currentId = currentTags[0]?.slice(func.PREFIX_SLICE_inUseAvatar);
                const currentName = currentId ? (func.AvatarName[currentId] ?? currentId) : '預設頭像';

                const avatarsChangeForm = new ActionFormData()
                    .title(`§^更換頭像`)
                    .body(`§r目前頭像: §a${currentName} §8| §7選擇已擁有的頭像`);
                playerAllAvatarsList.forEach((avatar) =>
                    avatarsChangeForm.button(avatar.name, avatar.path)
                );
                avatarsChangeForm.button(func.BACK_BUTTON_TEXT, '');

                avatarsChangeForm.show(player).then(res => {
                    if (res.canceled) return;
                    if (res.selection === playerAllAvatarsList.length) {
                        open_testForm(player);
                        return;
                    }
                    const chosen = playerAllAvatarsList[res.selection];
                    if (!chosen) return;

                    // 移除所有舊的裝備中頭像標籤
                    currentTags.forEach((tag) => {
                        player.runCommand(`tag @s remove "${tag}"`);
                    });

                    if (chosen.id !== null) {
                        player.runCommand(`tag @s add "${func.PREFIX_inUseAvatar}${chosen.id}"`);
                    }

                    player.runCommand(`playsound random.orb @s ~~~ 1 1.2`);
                    player.runCommand(`tellraw @s {"rawtext":[{"text":"§a>> §7已將頭像更換為 §f${chosen.name}"}]}`);
                }).catch(e => {
                    console.error(e, e.stack);
                });
                break;
            }

            default:
        }
    }).catch(e => {
        console.error(e, e.stack);
    });
}

// world.beforeEvents.chatSend.subscribe((chat) => {
//     let sender = chat.sender;
//     let chatTags = sender.getTags().filter(t => t.startsWith("hs:chatTag:")).map(e => e.slice(11));
//     let senderChatTag = ''; // normal chatTag
//     chatTags.forEach((r) => {
//         switch(r) {
//             case 'owner':
//                 senderChatTag = '';
//                 break;

//             case 'admin':
//                 senderChatTag = '';
//                 break;

//             case 'vip':
//                 senderChatTag = '';
//                 break;

//             default:
//         }
//     });
//     world.sendMessage(`${senderChatTag} §7${sender.name} §8> §f${chat.message}`);
//     chat.cancel = true;
// })
