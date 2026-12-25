import { world } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";

// adminForm | 管理員選單
export const adminForm = new ActionFormData()
    .title(`§&Admin form`)
    .body(`This is admin form`)
    .button(`CMD`, `textures/blocks/command_block`)
    .button(`Show tags`, `textures/ui/dev_glyph_color`)
    .button(`Good icons`, `textures/ui/icon_blackfriday`)
    .button(`Testing`, `textures/ui/icon_import`);

// mainForm | 區域傳送
export const regionForm = new ActionFormData()
    .title(`§^移動至區域`)
    .body(``)
    .button(`家園`, `font/ui/home`)
    .button(`大廳`, `font/ui/lobby`)
    .button(`河岸`, `font/ui/river`)
    .button(`礦場`, `font/ui/mine`)
    .button(`§<back>`, ``);

// iconForm | 圖標選單(給我放酷圖標的地方)
export const iconForm = new ActionFormData()
    .title(`§$Icon Form`)
    .body(``)
    .button(``, `textures/ui/icon_sign`)
    .button(``, `textures/ui/Feedback`)
    .button(``, `textures/ui/color_plus`)
    .button(``, `textures/ui/icon_best3`)
    .button(``, `textures/ui/icon_blackfriday`)
    .button(``, `textures/ui/icon_import`)
    .button(``, `textures/ui/invite_base`)
    .button(``, `textures/ui/icon_iron_pickaxe`)
    .button(``, `textures/ui/icon_map`)
    .button(``, `textures/ui/icon_new_item`)
    .button(``, `textures/ui/icon_none`)
    .button(``, `textures/ui/icon_random`)
    .button(``, `textures/ui/icon_recipe_construction`)
    .button(``, `textures/ui/icon_recipe_equipment`)
    .button(``, `textures/ui/icon_recipe_item`)
    .button(``, `textures/ui/icon_recipe_nature`)
    .button(``, `textures/ui/icon_spring`)
    .button(``, `textures/ui/icon_summer`)
    .button(``, `textures/ui/icon_fall`)
    .button(``, `textures/ui/icon_winter`);

// testingForm | 海量資料測試
export const testingForm = new ActionFormData()
    .title(`§$TEST FORM`)
    .body(``)
    .button(``, `textures/ui/icon_none`)
    .button(``, `textures/ui/icon_none`)
    .button(``, `textures/ui/icon_none`)
    .button(``, `textures/ui/icon_none`)
    .button(``, `textures/ui/icon_none`)
    .button(``, `textures/ui/icon_none`)
    .button(``, `textures/ui/icon_none`);