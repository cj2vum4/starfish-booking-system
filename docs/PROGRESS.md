# 施工紀錄 2026-10-02

## 每人價格的預設值改成「劇本時長＋場地費」（2026-12-25）

店家定價（與網站劇本頁相同）：4 小時以內 400、5 小時以內 450、超過 5 小時 500；場地費每人南港 +0、台北車站與新竹交大 +50。
原本邀請訊息與確認成團表單一律帶 400。

- **LIFF**：規則只寫在 `quote(minutes, venue)`，場地費是 `VENUE_INFO` 的 `fee`。
  - 邀請訊息（成團前）：例「500$（含場地費 50$）」；請店家推薦寫「400$ 起（依劇本時長）」；自選地點寫「場地費請洽店家」。
    時長用劇本目前的時長（開團後改過也算新的），讀不到才用這團保留的時段長度。成團後照舊寫店家確認的價格。
  - 店家確認成團：價格欄依選的劇本與場地自動帶入，下方列出算法；店家自己填過就不再蓋掉，清空後恢復自動帶入。
- 資料庫與 api 沒有改，不用部署 api。`games.price_cents` 仍不使用（邀請訊息也不再讀它）。
- 網站同日依店家確認改了三本的時長並已同步：三觀失控 4 小時、風起時想你 5 小時、病嬌3 4 小時（starfishlarp `731b044`）。
- 測試：`tests/liff.test.mjs` 加 3 項（定價規則、邀請訊息、確認成團表單）。
- 需要真人實測：在 LINE 裡分享或複製一次邀請訊息；店家打開一團，看價格欄與下方算法。

## 從 LINE 打開榮譽牆帶入玩家名字（2026-12-25 LIFF 上線 efd18c7；2026-12-26 店家部署 api 並重建選單）

網站榮譽牆已支援 `?name=`（starfishlarp `7efe356`：直接選到這位玩家的檔案，比對忽略空白與大小寫）。
預約系統這邊補上：

- LIFF「我的遊戲紀錄」「會員卡・兌換」的「看榮譽牆」帶綁定的名字（`GET /me/survey`：綁定核准或自己取的名字，
  審核中用申請的名字；讀不到照舊打開不帶名字的榮譽牆）。
- 「我的遊戲紀錄」的「填寫玩本記錄」改走 `#/survey`，和選單的玩後問卷一樣帶入名字（新玩家先取名字）。
- 新增 `?view=wall`；老玩家選單第 6 格「榮譽牆」改連 LIFF `?view=wall`，帶著名字轉到網站。
- 預約系統沒有送角色問卷（`問卷/`）的連結給玩家，所以那邊不用改。

上線步驟：推 main（LIFF 由 Pages 發布）→ 部署 api → `POST /hooks/richmenu-setup`（帶 `X-Sync-Secret`）重建選單。
2026-12-26 店家部署 api（入口檔指向 efd18c7）；/hooks/richmenu-setup：新玩家 richmenu-40c5d2c8…、老玩家 richmenu-31638d53…，連結 20 位老玩家，取代舊選單 2 個。
待真人實測：老玩家從選單和會員卡打開榮譽牆，會直接看到自己的檔案。

## 孤城配對校正：默契不看房間、另一半算告白、麗麗娜依不給情侶（2026-11-30）

店家看了舊資料驗證（只有 2 筆玩本記錄對得上問卷，無法判斷對錯；模擬看出默契幾乎必成、10 組只靠房間「甲板」）後決定：

- **默契組只看旅伴、插隊**（拿掉房間）。舊資料模擬：默契成功 35/36 → 33/36，且不再有只靠房間的。
- **旅伴題自己填的「另一半／女朋友／男朋友／伴侶…」算「告白」**：規則 `aliases`（題目、比對的字、算成哪個選項），
  顯示為「女朋友 → 想找機會告白的曖昧對象」。也用在默契比對。
- **麗麗娜依不給情侶玩家**（店家：怕身分綁定倒置、陣營失衡）：角色 `noCouple`。情侶＝另一半欄填了名字
  （「無／沒有／No／0／否／X／🈚／我也希望有」、只有表情符號都不算），或被同場的人填成另一半（名字互相包含、至少兩字）。
  `COUPLE_PENALTY` 15：大於任何答題加分，所以有非情侶可拿時一定讓開；避開要多排兩人反串（其中有人沒勾可接受）時
  才給情侶，並在配對建議標紅字「情侶玩家…請店家決定」，收齊通知寫「（情侶，請確認）」。
- 玩本記錄 2 筆「麗麗娜伊」改成「麗麗娜依」（店家要求統一；記錄已在 10/13 切到預約系統，補匯入會略過既有的列）。
- **上線（11/30）**：api v56＝`c600859`（SHA-256 10ccb5bf… 與 GitHub 一致），`/public/records` 200、`/me` 401。

## 角色問卷配對：加《孤城》（默契組、優先角色）（2026-11-28）

店家給的邏輯：旅伴「告白」→鐵男、陳懷安、麗麗娜依，「家人」→蔣古城、柳湘人，「自己」→夜神、蔣古城；插隊「旅伴已經在船上」→夜神、麗麗娜依。
先確定蔣古城、夜神、麗麗娜依；剩下靠默契：鐵男＋柳湘人、樓小蘭＋陳懷安各一組，兩人有一題選得一樣就配對成功。

- **api `matchRoles`** 擴充：
  - 角色 `weight`（優先角色每題分數 ×3）。
  - `pairs`（默契組）：同組兩人在旅伴／插隊／房間任一題選一樣 +2（兩人各記一半）。默契分數要看兩個人，改成整場窮舉（≤ 9 人，剪枝；
    舊資料每場 < 10 ms）；超過 9 份用原本的 DP 再兩兩交換角色改善。沒有默契組的劇本（群星、北國之春）照舊走 DP，結果不變。
  - 規則可設 `crossPenalty`：孤城設 6。預設 0.5 時，優先角色一題就 3 分，會為了加分多排人反串
    （舊資料 18 場模擬多出 4 人次），設 6 後只在性別數不夠時反串，默契成功率（70/72）不變。
  - 每人多回 `max`（這個角色的滿分：只算角色有選項的題目＋默契一半）與 `pair`（搭檔是誰、同選了哪幾題）。
- **LIFF**：說明優先角色倍數與默契組規則；每人顯示「默契組：和 X（角色）同選 …」，沒對上顯示紅字。
- **上線（11/28）**：api v55＝`ba27ac3`（SHA-256 d9274588… 與 GitHub 一致），`/public/records` 200、`/me` 401。
- 需要真人實測：下一場孤城問卷收齊時的通知與配對建議。

## 角色問卷收齊通知列出預計分配；配對建議顯示得分（2026-11-28）

店家要求：一場收齊時，通知直接寫預計分配（一行「名字 角色」）；點進去要看得到為什麼這樣分（得分）。

- **0044** `system_role_survey_session(script, play_date)`：送通知時（系統身分）讀那一場的回覆（最多 30 份），只給 service_role。
  測試 `tests/role_survey_session_notice.sql`。
- **api**：`deliverNotifications` 送 `role_survey_complete` 前，有配對規則的劇本就讀那一場、跑 `matchRoles`，把分配放進通知：
  「預計分配：」下每行「名字 角色」，反串加「（反串）」、硬分加「（性別不合）」，最後是配對建議連結。讀不到就照舊只送連結。
  `matchRoles` 多回 `maxScore`、`weights`、`crossPenalty`，每人 `score`、`penalty`、`ranking`（放在每個角色的得分，不含硬反串），每題 `points`。
- **LIFF 配對建議**：上方說明計分方式（各題幾分、反串扣幾分、全場總分最高）；每人顯示「得分 x / 滿分」與每題得分，
  以及「放在各角色的得分」，看得出為什麼沒拿到自己最高分的角色。
- **上線（11/28）**：0044 由 Claude 以連接器套用，`role_survey_session_notice.sql` 的檢查在正式資料庫 PASS（全部回滾）；
  api v54＝`14dd5ee`（SHA-256 a4a2ecda… 與 GitHub 一致），`/public/records` 200、`/me` 401。
- 需要真人實測：下一場問卷收齊時，店家 OA 收到的通知有預計分配；點連結看到得分。

## 角色問卷配對：加《北國之春》（2026-11-28）

店家給 DM 本「角色介紹」頁（每個角色的適宜性），說北國之春大概照這個分配。

- **api**：`ROLE_MATCH_RULES` 加《北國之春》：性別＋遭小偷／事後／標籤（複選）＋許願池（加分題）。
  六個角色各自對到 DM 本的適宜性（康斯坦丁愛說話編故事、維克多推理正義責任、鮑里斯成熟承受力強、
  索菲亞獨立細膩、尤里希強勢愛撕、娜塔莉魅力交流強）。許願池「隱藏的boss」對康斯坦丁與娜塔莉（店家確認）。
  - `matchRoles()` 支援 `multi`（複選題，勾的任一項符合就算）與 `bonus`（符合 +0.5；不符合不算 ✗、不影響「每題都符合」與「也完全適合」）。
  - 性別「我是男生，如果必要我願意反串」以前判斷不出性別，現在算男、可反串（「願意反串／願意玩／想體驗」都算可反串）。
  - 許願池的「我想拿兇手」**故意不寫進規則**：repo 公開，寫了等於公開誰是兇手；店家在配對建議的「・許願」看得到玩家勾了什麼。
- **LIFF**：加分題沒符合時顯示「・」不顯示 ✗；配對標籤可換行（北國之春的選項很長）；角色分配表不列角色沒有偏好的題目。
- 用正式資料（10/10、11/28 兩場各 6 份）在本機試跑，6 人都分到不同角色，願意反串的才反串。
- **上線（11/28）**：api v51＝`343acb7`（入口檔 import 該 commit；SHA-256 221e0d61… 與 GitHub 一致），部署後 `/public/records` 200、`/me` 401（未登入，正常）。
- 需要真人實測：店家後台 → 角色問卷回覆 →《北國之春》11/28 場次 → 看配對建議、套用。
- **店家校正（11/28 同日）**：遭小偷「感化他」→索菲亞、「先觀察」→娜塔莉；標籤 歡樂／直接→鮑里斯、尤里希，
  獨立／沉穩／責任感／老練→康斯坦丁、娜塔莉，善於觀察→維克多，溫柔→索菲亞；許願池最優先（weight 4，大於前三題總和）：
  吵架→尤里希、鮑里斯，隱藏的boss→康斯坦丁、娜塔莉，瘋狂推理→索菲亞、維克多。店家沒提到的選項沿用原本對應
  （報警→維克多、索菲亞；拔刀→鮑里斯、尤里希；善推理→維克多；可靠→鮑里斯；善於社交→康斯坦丁、娜塔莉；C位→鮑里斯、索菲亞、尤里希；事後一題不變）。
  `bonus` 改成一般的 `weight`；角色在某題沒有對應選項時（康斯坦丁的遭小偷）那題顯示「・」，不算 ✗（`neutral`）。
  上線：api v52＝`4a0b390`（SHA-256 73e1e451… 與 GitHub 一致），部署後 `/public/records` 200、`/me` 401。
  再校正：許願池「C位」→鮑里斯、尤里希、康斯坦丁（索菲亞拿掉）。上線：api v53＝`ad89569`（SHA-256 0d36c6ce… 與 GitHub 一致），`/public/records` 200、`/me` 401。

## 角色問卷：照舊寫進試算表、依場次智能配對角色（2026-10-21）

店家要求：① 舊的「角色問卷總表」照舊能看；② 一場的玩家都填完問卷後，系統自動配對角色。
（2026-10-11 以來的網站回覆其實都有進預約系統，店家一直在看試算表才以為沒收到。）

- **試算表**（starfishlarp）：`survey.js` 在預約系統收到後，另送一份（帶送出編號、`keepalive`、不等回應）到 `GoogleAppsScript_角色問卷.gs`；
  預約系統連不上時照舊只送舊的。6 小時自動匯入靠送出編號略過重複。`GAS_MIGRATION.md` 的「關閉角色問卷 Apps Script」取消。
- **0043**：`role_survey_responses.play_date`（標題含「日期」的第一題，觸發器自動算；舊資料一併回填）。
  網站送來的一份讓今天以後的某場（同劇本＋同遊玩日期）份數 ≥ `games.max_players` → 通知每位店家 `role_survey_complete`（同一場一次；管理員 OA 送）。
  新 RPC：`admin_role_survey_sessions`、`admin_role_survey_pick`（某場全部或勾選的，最多 30 份）、`admin_assign_role_surveys`（整批套用，一份找不到就全部不套用）。
  測試 `tests/role_survey_match.sql`。
- **api**：`ROLE_MATCH_RULES`（以 reviewKey 為鍵；目前只有《群星》，取自 DM 本角色分配表：性別＋夢境／天空／來信）與 `matchRoles()`：
  每題符合 +1；反串只給「可接受」的玩家（−0.5，同性別優先），角色不夠分才硬分（−10、標「性別不合」）；回覆比角色多的不分配。
  以位元 DP 求整場總分最高的分配。`/admin/role-surveys/sessions|match|assign`。
- **LIFF**：每本問卷頁上方列「場次」（份數／人數、已收齊），點開是「配對建議」：每人建議角色（可改下拉）、每題 ✓✗、反串提示、
  另一半與經驗、其他也完全適合的角色、角色分配表；「套用這個分配」寫進每份的分配角色（同一角色分給兩人會擋下）。
  沒填日期的回覆可以勾選後配對（現有 6 份群星就是這樣）。
- **群星問卷**加必填「遊玩日期」。其他問卷多半已有日期題；要讓別本也能自動配對，把 DM 本的角色分配表加進 `ROLE_MATCH_RULES`。
- **上線（10/21）**：api v50＝`c852159`；0043 由 Claude 以連接器套用（回填 34 份有日期的回覆），`tests/role_survey_match.sql` 在正式資料庫 PASS、全部回滾。
- **10/21 補登**：群星那 6 份（加日期題之前填的）店家說是 10/21 場，直接把 `play_date` 設成 2026-10-21，並手動排一則 `role_survey_complete` 給店家實測通知。
  網站 `36c2f16`：奉天1928、孤城、晴天神社、王座四份問卷補上必填「遊玩日期」，`tests/survey.test.js` 檢查每份問卷都有日期題（12 份都有了）。
- 需要真人實測：網站填一份 → 試算表出現同一份；同一場填滿 6 份 → 店家 OA 收到通知、點連結看到配對建議並套用。

## 介紹人改成從玩家名單選（2026-10-15）

店家定案：介紹點數維持「第一次來海星（生涯第一筆）」才算、全部自動發、雙方各 10 點。先做方案一（名單選擇）。
歷史資料：35 筆填過介紹人、27 次發點；8 筆是老玩家填了（拿不到點、本人不知道）；約 6 成介紹人同日同本也有記錄。

- **網站**（starfishlarp `960e2c7`）：介紹人改成打字搜尋、只能從玩家名單選（名單＝點數總覽已公開的名字，比對不分空白大小寫，
  不列自己）；名字已在名單裡就藏起介紹人、顯示「歡迎回來」；名單外的名字送不出去。送出一筆後「再新增一筆」也不再顯示。
  清單排在輸入框下方（表單卡片會裁掉浮動清單），完整打出唯一符合的名字就收起。390px 截圖檢查、沒有橫向捲動。
- **0042**：網站送出的生涯第一筆記錄填了名單外的介紹人 → `REFERRER_NOT_FOUND`（整筆不寫入）。不是第一筆照舊忽略介紹人；
  試算表補匯入照舊只記錄。計分規則不變。測試 `tests/referrer_list.sql`；`tests/play_records.sql` 的亂填介紹人改為預期退回。
- **上線（10/15）**：網站先推（新頁面看得懂新錯誤），再由 Claude 以連接器套用 0042；`tests/referrer_list.sql` 在正式資料庫 PASS、全部回滾。
- 之後可考慮：老玩家 LINE 會員卡的邀請連結／QR code 自動帶入介紹人。

## 點數規則調整：雙倍日只加倍基本點數、新手好運取代首玩（2026-10-15）

店家定案：平日雙倍只有基本點數加倍；新手好運取代首玩，生涯第一筆的這兩項合計只拿 5 點。

- **0041**：`_sf_add_play_record` 新送出的記錄（網站、切換後補匯入）照新規則；切換前的舊資料重播（`p_legacy`）照 Apps Script 舊規則。
  生涯第一筆只給新手好運、不給首玩（仍算「新本」任務）；雙倍日明細寫「雙倍日 基本x2」。設定「新手好運點數」改為 5。
  網站點數規則的說明文字一起改（「新手好運，取代首玩」「當天基本點數加倍」）。
- **上線（10/15）**：0041 由 Claude 以連接器套用，`tests/point_rules.sql` 在正式資料庫 PASS、全部回滾；正式設定「新手好運點數」＝5、雙倍日仍是「一,二,三,四」。api 與網站不用改。
- 已經算好的點數不回頭改（固定制）。切換後到 0041 之間照舊規則入帳的只有 10/14「仙女」那一筆（80 點，新規則是 30 點），
  要更正請店家在後台扣點。
- 測試：`tests/point_rules.sql`；`tests/gas_parity.test.mjs` 的逐筆送出比對改成把 Apps Script 每筆記錄點數照新規則重算後再比
  （獨立算法，14 個情境都一致）；`tests/play_records.sql`、`tests/store_points.sql` 的預期值改成新規則。

## 加好友 QR code 主視覺版（2026-10-15）

- 店家需求：玩家 OA @825gdzws 的加好友 QR code 要符合海星主視覺。
- `scripts/line_qr_image.py` 產生 `docs/assets/line-oa-qr-poster.png`（直式 1080×1350，含店名、標語、LINE ID）與
  `line-oa-qr-square.png`（方形 1200×1200）。配色、字體同圖文選單；QR 用 H 級容錯、米白底深咖啡圓點，中間放海星徽章。
- 指向 https://line.me/R/ti/p/@825gdzws；有裝 zxing-cpp 時程式會自動以 100%／50%／30% 尺寸解碼驗證，兩張皆通過。
- 待店家實測：用 LINE 掃描器與手機相機各掃一次確認跳到加好友頁；印刷時 QR 至少 3 公分寬。

## 我的遊戲紀錄列出玩本記錄（2026-10-14）

店家回報：玩家綁定老玩家後，「我的遊戲紀錄」仍是空的。原因是它只讀預約系統記錄出席的場次（`player_game_history`），
網站的玩本記錄從來不在裡面。切換後玩本記錄已在同一個資料庫，所以：

- **0040** `list_my_records`：會員卡同一套名字（`_sf_line_player`：核准的老玩家綁定，或新玩家取的名字）底下的玩本記錄，
  附上劇本目錄的名稱與海報。切換前不列；不列隱藏、「重複」、以及同一天已有出席紀錄的同一本。
  `my_played_games` 也算玩本記錄裡的劇本（開團時標「你玩過」）。測試 `tests/history_records.sql`。
- **api** `GET /me/history` 多回 `records`（0040 還沒套用時回空陣列）。
- **LINE 畫面**：出席場次和玩本記錄依日期混排，玩本記錄顯示年月日、角色與「玩本記錄」字樣；場數兩者合計。
- 部署順序不拘：LIFF 讀不到 `records` 當作沒有、api 找不到函式回空陣列。全部上線後玩家才看得到。
- **上線（10/15）**：0040 由 Claude 以連接器套用，`tests/history_records.sql` 在正式資料庫 PASS 並確認全部回滾（仍是 supabase、無測試資料）；
  api v49＝`387626e` 的入口檔（index.ts SHA-256 b6dfe046… 與 GitHub 一致；和 v48 `b3ba0f0` 只差 `/me/history`）。
  pg_net 實測 `/public/records`、`/public/play-records` 200，`/me/history` 未登入 401。8 位已綁定的老玩家都列得出玩本記錄（1–3 筆）。
- 店家定案：沒預約、也沒填玩後問卷的場次不記；玩家要加進紀錄就是填玩後問卷，點數照常給（不另做店家補記）。

## 移除 GAS：第 3 階段（店家點數管理）程式完成（2026-10-13）

店家選擇都照建議：兌換於核准時扣點（申請中先保留點數）、榮耀軌核准時自動生效、惡意記錄一鍵隱藏並作廢點數（可取消）、
沒綁 LINE 的玩家由店家直接兌換。神秘盒不做。細節見 `docs/GAS_MIGRATION.md`「第 3 階段實作」。

- **0039**＋`tests/store_points.sql`：兌換申請與審核、補點／扣點、作廢、隱藏與取消隱藏、精選心得、別名、合併同一人、榮耀軌、
  點數規則／獎勵／任務、月報；隱藏的記錄不出現在公開心得、不算場次、不能按讚。所有店家寫入要先切換。
- **api**：玩家兌換路由、店家管理路由、兌換通知文字（店家走管理員 OA、玩家走玩家 OA）、店家 OA 圖文選單（`POST /admin/richmenu/store`）。
- **LINE 畫面**：會員卡「申請兌換」／「我的兌換申請」；店家「兌換審核」「玩家點數」「心得管理」「點數規則・獎勵・任務」「玩本月報」、
  「設定店家 OA 選單」；`?view=redemptions|players|reviews|admin` 可直接開。390px 截圖檢查過、沒有橫向捲動。
- 測試：npm test 全過（新增 `tests/store_points.test.mjs`、`tests/store_points.sql`、LIFF 錯誤訊息涵蓋 0039 所有錯誤代碼）。
- **上線（10/13）**：店家貼上 0039；第一次跑 `tests/store_points.sql` 因為正式資料庫有啟用中的每月任務而失敗（測試假設空資料庫），
  改成在測試交易內停用任務、只用自己建的獎勵、月報比增量後，Claude 以連接器在正式資料庫跑 PASS 並確認全部回滾（仍是 gas、無測試資料）。
  api v46（`c4d2997`，入口檔比對 SHA-256 一致）；pg_net 實測 `/public/records` 200、`/me`／`/me/redemptions`／`/admin/redemptions` 401、
  心得清單 503 `live:false`。`main` 推上 GitHub Pages，新畫面與 `richmenu-store.jpg` 皆 200。
- **管理員 OA 上線（10/13）**：第一個管理員 OA「劇本殺主持人通知」（@585rwuhx）在別的 Provider，LINE 給的使用者 ID 不同，
  加了好友仍傳不到（LINE 通知卡顯示「傳不到你」）。店家在「海星劇本殺」同一個 Provider 底下新建「海星劇本殺通知」（@511ifvnd）、
  重發 token 貼進 Secrets 後 ✅。api v47 起 LINE 通知卡會顯示兩個 token 各是哪個 OA（名稱與 @ID）。
  **管理員 OA 必須和玩家 OA、LINE Login 在同一個 Provider。**
- **切換完成（10/13）**：15:59（台灣）店家按「設定店家 OA 選單」，`POST /admin/richmenu/store` 回 200（管理員 OA 建好「海星選單・店家」並設為預設）。
  16:21 匯入時「玩家」分頁有 Mia、芸各兩列（需要留意 2 項）；店家整理後 16:24 再匯入（玩家 62、記錄 125、帳本 307、需要留意 0）→ 對帳 → 切換。
  Claude 查證：`record_state.source='supabase'`、`went_live_at` 16:24:50；切換時重抓的 Apps Script 總覽對帳 62 位 matched、0 差異；
  16:25 排程補匯入 added 0／skipped 125；pg_net 實測 `/public/play-records` 200 `live:true`（125 則）、`/public/records` 200 `live:true`（62 人）。
  之後兌換、補點、精選、隱藏都在 LINE 店家後台做，不再改試算表。
- **需要真人實測**：玩家在會員卡申請兌換 → 管理員 OA 收到通知 → 審核核准 → 玩家收到通知、餘額正確；店家 OA 圖文選單六格都打得開。

## 移除 GAS：第 0／1 階段上線、第 2 階段（玩本記錄與點數）程式完成（2026-10-12）

店家授權 Claude 透過 Supabase 連接器代為部署（秘密仍由店家自己貼）；第 2 階段的預設規則店家回覆「都照建議」。

- **第 0／1 階段已部署**：0034（排程）、0035（角色問卷）由 Claude 用連接器套用；api v42、line-webhook v14 由連接器部署，
  取回雲端內容比對 SHA-256 與 GitHub `630b995` 相同。`/hooks/tick` 從 02:30 UTC 起每 5 分鐘回 202。
  連接器遇到含 `delete` 的 SQL 要店家在 App 按確認、60 秒沒按就逾時（整批回滾），所以 0035 的 `admin_delete_role_survey`
  與 `tests/role_survey.sql` 留給店家在 SQL Editor 貼上（重試三次仍逾時）。
- **第 2 階段（0036＋api＋LIFF＋網站）**：細節與「哪些地方刻意和 Apps Script 不同」見 `docs/GAS_MIGRATION.md`「第 2 階段實作」。
  - 資料庫照 Apps Script 規則在送出當下算點並固定；`record_state.source` 是切換開關，切換前所有新路由回 503 `{live:false}`，
    網站、會員卡、取名、回歸禮都照舊走 Apps Script——**部署後、切換前，玩家看不到任何差別**。
  - 店家畫面「玩本記錄與點數（搬家）」：共用試算表 → 匯入（整批取代，可重來）→ 對帳（逐人比對 6 欄）→ 切換；切換後可「補匯入新記錄」與「緊急切回」。
  - 店家定案：介紹人必須是已有玩家；按讚維持一個瀏覽器一次；作廢只作廢那筆點數；首探依送出順序。
- 多角度審查（規則、安全、出錯情境、上線維運四個角度＋逐項反證；部分反證因用量上限沒跑完，其餘由我逐項重現確認）後修正：
  - **權限**：內部 `_sf_*` 函式原本連 `service_role` 都收回，api 呼叫的每個玩本記錄函式在正式環境都會「permission denied」；
    改成和以前的 migration 一樣授權給 `service_role`，SQL 測試改以 `service_role` 執行（本機測試以前是超級使用者，所以沒抓到）。
  - **緊急切回後整批匯入會刪掉切換後的資料**：記下第一次切換時間 `went_live_at`，之後拒絕整批匯入、帳本不能刪；
    店家畫面多一個「已緊急切回」狀態，只給「切回預約系統」。
  - 新送出的記錄：劇本必須在劇本目錄、日期不在未來；公開回應不帶歸戶名；按讚先查心得存在再鎖。
  - 匯入照 Apps Script：沒有時間戳記的舊列不算補登、文字時間戳記照 `parseDate_` 讀、帳本沒填歸戶名的列不算（列為需要留意）、
    雙倍日填數字 6（星期六）不會被當成日期、同名的多個「角色」欄都讀得到。
  - 切換後出錯：資料庫暫時出錯回 503 而不是舊資料或「還沒切換」；讀不到切換狀態時回歸禮與取名等下次重試；
    寫入排隊超過 4 秒就放棄（避免事後又寫進來變兩筆）；補匯入改每 10 分鐘，結果與失敗代碼顯示在店家畫面；
    第一次切換前重讀 Apps Script 總覽（10 分鐘內）；匯入時每個時區只建一個日期格式器（省 Edge CPU）。
  - 網站：記住預約系統上次的回答（已切換／還沒），還沒切換時不久等、心得與 CSV 同時讀；已切換時讀不到就沿用快取、
    按讚失敗收回、改送 Apps Script 的記錄說明約 10 分鐘內入帳；修好偶發失敗的計時測試。
- 上線（10/12 15:48 UTC）：api v44（改用固定 commit 的入口檔部署；v43 整份貼上被截斷、約 1 分鐘無法啟動，期間沒有任何請求）、
  網站 `1175bc7`、LINE 店家畫面 `ac83a61`。用 pg_net 從資料庫實測：`/public/records` 200、`/public/play-records` 503 `live:false`、
  `/me` 401，15:50 排程 202。0036 尚未套用，所以一切照舊走 Apps Script。
- 測試：`tests/play_records.sql`（規則、匯入、對帳、切換、權限）PASS；`tests/gas_parity.test.mjs` 用真正的 .gs 產生 14 份試算表，
  匯入結果與逐筆送出結果都和 Apps Script 相同；api 新增 8 項；npm test 全過。網站 tests/run.sh 新增「切換之後」情境全過；
  順手修好送出結果卡在「重複」「每日上限」時說明文字不顯示（`.award-card` 的 `display:flex` 蓋過 `hidden`）。
- **2026-10-13 店家在 SQL Editor 貼上** 0035 最後一段、`tests/role_survey.sql`、0036、`tests/play_records.sql`，兩個測試都 PASS。
  Claude 查證：`record_state.source='gas'`、沒有匯入資料、測試資料全數回滾、內部函式只授權 service_role、10 張表都開 RLS；
  以 pg_net 實測 api：心得清單與送出回 503 `live:false`（網站照舊走 Apps Script）、點數總覽 200（Apps Script 副本）。
- **10/13 第一次匯入失敗（已修，0037）**：Supabase 經 PostgREST 呼叫時載入 safeupdate，0036 匯入函式裡「整表刪除」與
  `record_state` 的「整列更新」沒有 WHERE，被拒絕（21000「DELETE requires a WHERE clause」），資料庫沒有任何改變；
  切換、補匯入也會遇到。本機 PGlite 沒有 safeupdate 所以沒測到。0037 只在這 4 個函式加上 `where true`／`where id`；
  `tests/database.test.mjs` 新增檢查：migration 跑完後任何函式裡都不能有沒 WHERE 的 DELETE／UPDATE。
- **10/13 匯入、對帳完成**：店家貼上 0037 後匯入成功（玩家 62、記錄 126、帳本 307 列、需要留意 2 項）。第一次對帳 62 位玩家的
  累積／已兌換／餘額／場次／探員編號全部一致，只有 59 位「最後遊玩日」寫法不同（Apps Script 送 `String(date)`），逐筆確認都是同一天；
  0038（Claude 以連接器套用）改成以日期比對後 **matched=true、0 差異**。沒有探員編號的 3 位（Celine、查查、語捷）只有帳本點數、沒有玩本記錄，
  與 Apps Script 相同。尚未切換（等第 3 階段）。
- **店家要做的事（依序）**：
  1. ~~SQL Editor 貼上角色問卷最後一段＋ `tests/role_survey.sql`~~（10/13 完成）。
  2. 管理員 OA：發行 Channel access token，自己貼到 Supabase Secrets 的 `LINE_ADMIN_CHANNEL_ACCESS_TOKEN`；Secrets 刪除 `GOOGLE_SHEET_ID`。
  3. 「角色問卷總表」與「玩本記錄」兩份試算表共用給服務帳戶 `starfish-freebusy@larpyoutube.iam.gserviceaccount.com`（檢視者）。
  4. ~~SQL Editor 貼上 0036 與 `tests/play_records.sql`~~（10/13 完成，PASS）。
  5. 試算表「重算所有點數」→ LINE 店家後台「玩本記錄與點數（搬家）」：匯入 → 對帳。**第 3 階段做好之前先不要按切換。**

## 移除 GAS：第 0 階段（管理員 OA）＋第 1 階段（角色問卷）（2026-10-11）

整體計畫與店家定案見 `docs/GAS_MIGRATION.md`。

- **第 0 階段：店家通知走管理員 OA。** 新揪團、滿團待確認、老玩家綁定申請，以及 line-webhook 的「玩家私訊提醒」，
  在設定 `LINE_ADMIN_CHANNEL_ACCESS_TOKEN` 後改由管理員 OA 發送，用它自己的免費額度。管理員 OA 傳不到時
  （沒加好友或不同 Provider：400／403／404；token 失效：401；每月免費則數用完：429）自動改由玩家 OA 送出，記錄 `VIA_PLAYER_OA_<碼>`，不會漏。
  玩家通知（加入、滿團、成團、取消、解散、綁定結果）一律走玩家 OA。店家後台新增「LINE 通知」卡，用 LINE profile API 檢查兩個 OA 傳不傳得到自己。
- **移除 Google 試算表報表匯出**（店家沒在用）：`/admin/sheets/export`、`GOOGLE_SHEET_ID` 移除；api 向 Google 只申請 `spreadsheets.readonly`。
- **第 1 階段：角色問卷。** 0035 `role_survey_responses`（RLS、只有店家 RPC 能讀改刪）、刪除記號 `role_survey_tombstones`、
  排程工作表 `scheduled_jobs`；`POST /public/role-survey`（只收劇本目錄裡的名稱、單次 16 KB、蜜罐、全站 10 分鐘 30 份／一天 200 份或 5 MB）；
  LINE 店家後台「角色問卷回覆」：依劇本看回覆、填分配的角色與備註、刪除（留下不含內容的記號，重新匯入不會帶回來）、
  匯入舊「角色問卷總表」（服務帳戶唯讀；以分頁＋時間辨識列，之後在試算表改字不會重複；右邊的「分配角色」「備註」欄會帶進來）。
  每次送出帶「送出編號」，重送或改送舊 GAS 的副本都認得出是同一份。
  網站 `survey.js` 先送預約系統，連不上／還沒部署／伺服器錯誤／暫時收太多才改送舊 GAS；共用總表後 api 每 6 小時自動匯入這些列。
- 審查（三個角度＋逐項反證，2026-10-11）後修正：刪除不再被重新匯入復原、匯入鍵不受試算表編輯影響、401／429 也退回玩家 OA、
  防灌爆改為劇本白名單與每日量、問卷回應對任何來源可讀（避免讀不到結果而重送）、同秒回覆翻頁不漏、
  「看更早的回覆」保留還沒儲存的輸入、line-webhook 記錄 `VIA_PLAYER_OA`、文件更新。
- 測試：npm test（新增 OA 分流、問卷 API 7 項、tests/role_survey.sql）全過；網站 tests/run.sh 新增問卷 6 種情況 35 項、
  `tests/survey.test.js`（12 份問卷的劇本名稱都對得到 reviewKey）。LINE 店家畫面以假 LINE SDK＋假 API 在 390 寬截圖與操作檢查
  （列表、展開、翻頁保留輸入、店家後台通知卡）。
- **店家要做的事（依序）**：
  1. 管理員 OA：確認它的 Messaging API channel 和玩家 OA 在同一個 Provider（劇本殺玩家通知 2005594335）；
     發行 Channel access token，自己貼到 Supabase Secrets 的 `LINE_ADMIN_CHANNEL_ACCESS_TOKEN`；用自己的 LINE 加管理員 OA 好友。
  2. SQL Editor：套用 `supabase/migrations/202610110035_role_survey.sql`，再跑 `tests/role_survey.sql`（須 PASS）。
  3. 部署 api 與 line-webhook 兩支 Edge Function（貼 GitHub main 最新檔案，比對 SHA-256）。
  4. Supabase Secrets 刪除 `GOOGLE_SHEET_ID`；舊的報表試算表若有共用給服務帳戶（編輯者），請移除共用。
  5. LINE 店家後台 →「店家後台：場次總覽」看「LINE 通知」卡應顯示「✅ 店家通知由管理員 OA 發送」。
  6. 舊角色問卷：把 Google 試算表「角色問卷總表」共用給服務帳戶（檢視者），在「角色問卷回覆」按「匯入舊回覆」；之後每 6 小時自動匯入。
- 真人待驗收：玩家填一份網站角色問卷 → 店家在 LINE「角色問卷回覆」看得到；另一個帳號私訊玩家 OA → 提醒從管理員 OA 收到。

## 定時排程、取名防呆、篩選標籤、官網預約直達開團頁（2026-10-11）

依 10/11 優化建議，店家指定先做三項（第 5、10 點與排程），並同意改官網預約連結。

- **定時排程（0034）**：pg_cron 每 5 分鐘執行 `public._sf_tick()`，以 pg_net 呼叫 api `POST /hooks/tick`；
  api 立刻回 202，背景取消開場時間已過的揪團、分批送出待送／失敗的 LINE 通知（每批 20 則、最多 5 批或 30 秒，剩下的下一輪再送）。
  修正 10/8 檢查報告第 2 項：以前失敗的通知要等下一位玩家按按鈕才會重送。
  - 叫醒 api 用一次性通行碼：資料庫產生、只存 SHA-256、10 分鐘內有效、用過即刪；排程指令裡沒有任何密碼，不需要店家另外保管。
    錯誤或重複使用的通行碼回 401 INVALID_TOKEN，不會送出任何東西。
  - 另有每日清理 `starfish-tick-cleanup`（台北 03:17）：pg_cron 的執行紀錄只保留 7 天。
  - 停用：SQL Editor 執行 `select cron.unschedule('starfish-tick'); select cron.unschedule('starfish-tick-cleanup');`
  - 用量：每月約 8,600 次 Edge Function 呼叫（免費額度 50 萬次）；只有真的有通知要送時才計入 LINE 訊息額度。
- **新玩家取名（10/8 報告第 3 項）**：`POST /me/survey/name` 讀不到網站最新名單、只剩舊副本時，回 503 RECORDS_UNAVAILABLE
  （「暫時讀不到海星網站的玩本記錄，請稍後再試」），不再拿舊名單判斷名字沒人用；舊副本裡已有的名字照樣回 409。
  第一輪（讀＋重試）失敗時仍讀第二輪：Apps Script 冷啟動常在第二輪就有結果（審查時以模擬冷啟動 35／60 秒重現）。
- **開團篩選標籤**：LIFF 改用網站的 7 個核心標籤（情感／推理／陣營／歡樂／微恐／新手／繁體，順序同網站），精確比對；
  原本的「驚悚」「機制」移除。57 本每個標籤都至少對得到 11 本。
- **官網預約連結**（starfishlarp）：57 個劇本頁最下方「立即預約」改連
  `https://liff.line.me/2011840025-6cuU9x8P?view=create&game=<scripts.js id>`，在 LINE 直接打開開團頁並選好劇本（未加好友會先被引導加 OA）。
  順手修好《眠夢不老泉》《瘋兔子白又白…》兩頁：按鈕原本只跳「即將跳轉至預約頁面...」不會跳轉。
  starfishlarp 新增 `tests/cta.test.js` 檢查每頁連結與 id；CLAUDE.md 規則同步更新。
- 店家要求一併修好《天才在左我在右》：「審判者／卡牌持有者」線上遊玩入口原本固定在右下角，手機上會蓋住「立即預約」與「玩家評價」，
  電腦版也蓋住「玩家評價」；已移到預約按鈕上方的內容裡（同瘋兔子做法），360–1280 寬實測都不再遮擋。
- 店家回覆（記錄供後續規劃）：
  - LINE OA 目前是輕用量（每月 200 則免費），每月最多成團約 4 場。估算一團 6 人從開團到成團約 18 則推播，4 場約 72 則，
    加上未成團揪團與聊天提醒，目前額度足夠；若之後加「開場前一天提醒」等通知要再估一次。
  - 只有一位主持人；同一天不接不同地區的場次（南港＋台北車站同一天可以，新竹交大不能和台北同一天）。尚未做成系統規則，見 HANDOFF 待辦。
- **LIFF 登入來回保留劇本**：官網按鈕開到 `?view=create&game=<id>` 後，若需重新經過 LINE 登入（外部瀏覽器、ID token 過期），
  原本會回到沒有 `game=` 的網址、劇本沒被選好；改為第一次登入帶原始網址回來。`tests/liff.test.mjs` 以模擬瀏覽器實際執行頁面驗證。
- **審查（三個角度＋逐項反證）**修正：上述取名第二輪、LIFF 登入保留 `game=`、`tick_tokens` 權限收緊為 service_role 只能 select／delete
  （Supabase 預設權限原本會讓它能自己寫入通行碼）、HANDOFF「恢復排程不要重跑整個 migration」、SECURITY 補上 pg_net 對 PUBLIC 的預設權限。
  官網 `tests/cta.test.js` 的 id 規則改成與預約資料庫相同（小寫英數與 -）。
- **真 Postgres 整合測試**（PG16＋自行編譯 Supabase 同版 pg_cron 1.6.4、pg_net 0.20.4，不連正式環境）：34 個 migration 全部套用、
  24 份 SQL 測試全 PASS（tick_schedule 走 pg_cron 分支；改動排程內容會被抓到）；排程 03:05、03:10 自動觸發成功；
  pg_net 於 commit 後才送出；一次性通行碼 202／重用 401；過期揪團取消、通知送出、失敗通知重送、分批 20／20／4 皆正常；清理工作只刪本專案 7 天前紀錄。
  未驗證的一段：用正式網址走 HTTPS 拿到 202（需要改系統憑證，環境不允許）；已確認請求以正式主機名稱送出並驗證憑證，
  202 路徑以只差網址的函式副本驗證。上線後以 `net._http_response` 的 202 確認。
- npm test（Node 22.22，型別剝除）：126 passed、0 failed；新增 tests/tick.test.mjs（6 項）、tests/tick_schedule.sql、取名、標籤、LIFF 登入各 1 項。
- **店家要做的事（依序）**：
  1. Supabase → Edge Functions → api → Code：貼上 GitHub main 最新的 `supabase/functions/api/index.ts` → Deploy，比對 SHA-256。
  2. SQL Editor：貼上 `supabase/migrations/202610110034_tick_schedule.sql` → Run（Success）。
  3. SQL Editor：貼上 `tests/tick_schedule.sql` → Run，必須出現 PASS（會一併確認排程已建立）。
  4. 約 5 分鐘後：Integrations → Cron → Jobs 看 `starfish-tick` 有成功紀錄；或執行
     `select status_code, created from net._http_response order by created desc limit 3;` 應為 202。
- 真人待驗收：玩家用一般瀏覽器與 LINE 內開官網劇本頁 → 按「立即預約」→ LINE 開團頁已選好該劇本；
  新玩家（未加好友）同一路徑會先被要求加 OA。

## 部署版本對齊（2026-10-09）

- 店家手動部署 api 時用了 f2e7d3b（會員頁效能），覆蓋掉 10/8 已上線的「成團前完整日曆重查」（e9ca0db）。0032 保留舊 RPC，期間確認成團仍可用但不重查日曆。
- 已改部署 HEAD 682e170 的 api（LF SHA-256 654d6e81…4efb，含會員頁效能＋成團前日曆重查），重新載入後雲端一致；npm test 116 passed。
  line-webhook 核對為 a2e5d706…867f8（與 HEAD 一致，未變動）。線上：health/calendar 200、public/records 200、未登入 /me 401、未簽章 webhook 401。
- 之後部署 api 一律用 GitHub main 最新 commit 的檔案，並比對 SHA-256。

## OA 聊天訊息提醒私人 LINE、付款方式（2026-10-08）

- 店家指定付款方式 LINE Pay、現金、轉帳：OA 商業簡介已登錄，後台顯示「所有內容已公開」。電話與地址仍不顯示。
- 新增 0033 與 Webhook message 處理：一對一玩家訊息（文字／圖片／貼圖等）送提醒到既有唯一管理員「興煜」的私人 LINE。收件人固定於設定表，不因日後新增管理員自動擴大；本次核對該帳號仍為 active OA 好友。
- 提醒只寫「有玩家傳來訊息」與 OA 聊天入口，不轉傳訊息內容、媒體、玩家名稱或 ID。事件只保留去重中繼資料；新表全開 RLS，只有 service_role 有權限。
- 預設同一位玩家 5 分鐘內只提醒一次；不同玩家各自提醒。店家自己／其他管理員傳給 OA 的訊息不觸發；群組、多人聊天室、postback 及舊事件不觸發。提醒不受客服時段限制。
- 獨立通知佇列不干擾揪團通知。LINE Retry Key 避免推播成功但回寫失敗後重複通知；429／5xx／網路故障回 500 保留 LINE Webhook redelivery 重送。超過一天的提醒略過；永久性 4xx／已封鎖略過，沒有新增額外排程。
- npm test（Node 24）：116 passed、0 failed、0 skipped；新增 8 項 Webhook 提醒測試與 SQL 去重／冷卻／固定收件人／權限／回滾測試。
- 雲端：0033 套用成功（SHA-256 535e7b4b…8135b），SQL 測試 PASS 並 ROLLBACK；事後核對 enabled=true、cooldown_seconds=300、recipient=興煜、friend_status=active、test_events=0、queued_alerts=0。
- Webhook 已部署，重新載入後原始碼與本機完全一致（LF SHA-256 a2e5d706…867f8），未簽章線上請求回 401 invalid_signature。既有 API 不需修改。
- 真人待驗收：請另一個 LINE 帳號傳文字或貼圖到 OA，興煜私人 LINE 應在海星聊天室收到提醒；點連結進 OA 回覆。同一帳號 5 分鐘內連續訊息只提醒一次；興煜自己傳訊息不觸發。
- 這類 Messaging API push 計入 OA 訊息額度；手機是否跳出通知仍取決於私人 LINE 的海星聊天室及系統通知設定。
- 證據：docs/evidence/line-oa-payment-2026-10-08.png、oa-message-alerts-cloud-pass.png、oa-message-alert-settings.png、oa-message-alert-webhook-deployed.png（本機）；前版與精確 release 留在 docs/backups/（不推送）。

## LINE OA 帳號設定補齊（2026-10-08）

- 店家追加定案：電話與地址不顯示；營業時間全年無休、24 小時，客服時間每天 09:00–24:00。商業簡介七天皆 00:00–00:00（LINE 預覽顯示「24小時營業」），備註「全年無休，24小時營業；客服09:00–24:00」，已公開。
- 聊天回應時間七天皆設 09:00–23:59（LINE 編輯器以 23:59 表示當日最後一分鐘），Asia/Taipei；重新載入後逐日核對。未設定例假日覆寫，沿用每日時段。
- 依店家對網址重複的疑問，歡迎訊息精簡為 200 字的下方圖文選單引導，移除三個網址，加入 24 小時營業、客服時段與凌晨可留言說明；儲存後重新載入核對。商業簡介預約連結保留供帳號主頁使用。
- 付款方式尚未填；用途是對外告知可接受的付款方式，待店家決定要不要展示。證據：docs/evidence/line-oa-welcome-menu-2026-10-08.png、line-oa-response-hours-2026-10-08.png（本機）。
- 海星劇本殺 @825gdzws：帳號經營目的設為「吸引客人來店，並成為常客」。
- 狀態消息補上「劇本預約・揪團・會員集點」，已公開。
- 歡迎訊息補上開團／我的揪團、缺人場次、官網劇本介紹、老玩家綁定指引與聊天室聯絡方式；設定僅首次加入好友傳送，已儲存並核對預覽。
- 商業簡介介紹補上「劇本預約與揪團，場地、時間及費用以成團確認為準」；新增「劇本預約・我的揪團」LIFF 連結，保留既有官網、IG、YouTube。已儲存並公開，畫面顯示「所有內容已公開」。
- 核對聊天、加入好友歡迎訊息、Webhook、接收媒體與檔案已開啟；保留原有回應模式與圖文選單。
- 尚待店家提供真實對外電話、固定門市地址（若有）、營業／客服時間、付款方式；目前不填推測資料。未發送測試或群發訊息。
- 真人驗收：新玩家首次加好友，確認歡迎訊息與三個入口可點擊；在 LINE 查看商業簡介及新增預約入口。
- 本次只更動 OA 後台設定與施工紀錄，未變更業務程式。畫面證據：docs/evidence/line-oa-welcome-2026-10-08.png（本機）。

## 成團前完整日曆重查（2026-10-08）

- 新增 0032：確認成團檢查完整實際場次區間，同長／縮短／延長都排除外部忙碌；保留既有 RPC 與已確認重送的冪等行為。
- API：先取得店家授權的實際時段，即時同步 Google／Outlook，再以 checked RPC 確認；劇本時長於查詢期間改變時拒絕，請重新操作。日曆故障在成團前回 503；成團後寫入故障仍可重試。
- 新增 tests/confirm_calendar_recheck.sql，含撞期回滾、不產生場次／成團通知、時長變動、縮短尾段釋出、重送及權限；API 測試涵蓋 Google／Outlook 故障、查詢順序、每次即時讀取及已確認重送。
- npm test：107 passed、0 failed、0 skipped。
- 雲端：0032 套用成功（SHA-256 14281207…3e7a3）；tests/confirm_calendar_recheck.sql PASS，測試交易 ROLLBACK；事後核對 test_users=0、test_games=0、full_window_check=true。
- API 已透過 Dashboard 部署，重新載入後內容與 release artifact 完全一致（LF SHA-256 2dd7839d…b456e）；部署版本額外跑成團／取消 API 7 項測試全過。線上健康檢查 200，未登入 /me 與確認成團均 401。
- 部署前比對發現雲端仍未包含 HEAD f2e7d3b 的兩處會員頁效能調整；為只處理本次需求，保留雲端既有會員流程。精確 release 與前版備份保存在本機 docs/backups/api-confirm-recheck-release.ts、api-before-confirm-recheck-cloud.ts（不推送）；本機主 source 含既有會員效能調整，仍通過完整 107 項測試。
- 證據：docs/evidence/confirm-calendar-recheck-pass.png、confirm-calendar-api-deployed.png（本機）。
- 需真人驗收：開團後在主日曆加入重疊行程，確認成團應被擋下；移除衝突後再確認成功。

## 功能完整性檢查（2026-10-08）

- Node v24.11.1：npm test 104 passed、0 failed、0 skipped；31 個 migration 本機套用與 21 份 SQL 測試通過。
- 線上 LIFF／config 與本機內容一致；未登入 API 與無簽章 webhook 均 401；日曆健康檢查 200。
- 發現三項優先補強：確認成團未重新檢查整段外部日曆、通知重送依賴下一次成功操作、新玩家取名於來源離線時仍接受過期名單。
- 補充重現只在本機使用合成回應，沒有更動正式玩家資料、點數、揪團或通知，也沒有修改業務程式或部署。
- 真人待驗收：session 到期重新登入、真實問卷送出耗時、P12 的 20–50 位玩家／10 團／5 場。
- 完整範圍、證據、限制與修正建議見 `docs/FUNCTIONAL_REVIEW_2026-10-08.md`。

## 已完成並驗證

- Supabase starfishlarp：Healthy、Tokyo，原有 public schema 無資料表。
- 本機建立獨立 starfish-booking-system 專案與 Git repository。
- 透過 SQL Editor 套用 202610020001_line_identity.sql。
- 建立 users、players、line_webhook_events；RLS 全部開啟。
- ingestion RPC 僅 service_role 可執行，anon/authenticated 無讀写權限。
- 在雲端執行 tests/database.sql：PASS；所有 synthetic records 均 ROLLBACK。
- npm test：9 passed，0 failed。
- 透過 Dashboard 部署 line-webhook，Settings 顯示部署成功及正式 endpoint。

## LINE 連線設定已完成

- 帳號持有人已儲存 LINE_CHANNEL_SECRET，並明確同意改用 LINE HMAC 驗證。
- 已關閉 line-webhook 的 legacy JWT gate；本機 config.toml 與雲端一致。
- 線上無簽章及錯誤簽章測試均回傳 401 invalid_signature。
- LINE Console 已儲存 webhook URL，Verify 顯示 Success。
- Use webhook 與 Webhook redelivery 都已開啟並核對 checked=true。
- Channel access token 尚未發行，現階段接收好友事件不需要此 token。
- Messaging API 的 Provider 為「劇本殺玩家通知」，ID 2005594335。

## 實機驗收通過

- 帳號持有人已用手機完成封鎖／解除封鎖。
- 實際資料庫查詢：users_total=1、active_users=1、blocked_users=0。
- follow_events=1、unfollow_events=1，兩個事件沒有產生重複使用者。
- 最後處理時間：2026-10-02 16:55:13.421292（Asia/Taipei）。
- 此結果驗證 LINE → HMAC webhook → Postgres RPC → users 的真實入庫路徑。
- 實際好友事件和玩家紀錄保留；沒有刪除或回滾真實資料。

## P2 核心資料模型（已套用雲端並驗收）

- 新增 202610020002_booking_core.sql：games、groups、group_members、events、bookings、
  booking_participants、payments、payment_allocations、player_game_history、invite_tokens、
  notification_logs、app_sessions、admin_users、audit_logs，全部開啟 RLS、只授權 service_role。
- 席位上限由資料庫 trigger 鎖定 events 列後檢查（SOLD_OUT／EVENT_CLOSED），不可降容量低於已佔位。
- 新增 tests/booking_core.sql，並以 PGlite（模擬 Supabase 預設權限）於本機執行兩個 migration 與兩份 SQL 測試。
- 本機測試抓到 audit_logs_id_seq 會被 Supabase 預設權限開放給 anon/authenticated，已在 migration 中 revoke。
- npm test：11 passed，0 failed。
- 透過 SQL Editor 套用 202610020002_booking_core.sql（內容 SHA-256 3d7a20bc…a836e，與本機檔一致）：Success。
- 雲端 tests/database.sql 與 tests/booking_core.sql 均 PASS，合成資料全部 ROLLBACK。
- 套用後核對：public 表 17 張、users_total=1、active_users=1、測試殘留 0；真實資料未變動。
- 20 個 concurrent request 搶最後 1 席屬 P6，需在雲端以多連線實測；PGlite 為單連線，無法代替。

## 開團／加入／預約／取消 RPC（已套用雲端並驗收）

- 新增 202610020003_booking_rpc.sql，12 個 RPC 僅 service_role 可執行；p_actor 由後端 session 決定。
- 開團：create_group、create_group_invite、reserve_group_seat、join_group、claim_invite、leave_group_seat、cancel_group。
- 成場：admin_confirm_group_event（僅 admin_users）。
- 預約：create_booking（多人代報）、join_event、create_participant_claim、cancel_participant（單人取消）。
- 所有寫入先鎖 group／event 列再檢查名額；request_id 重送冪等；每個操作寫 audit_logs。
- tests/booking_rpc.sql 涵蓋 P2／P4／P6 手冊驗收項；npm test 12 passed。
- 透過 SQL Editor 套用 202610020003_booking_rpc.sql（SHA-256 fd99cf23…40903，與本機檔一致）：Success。
- 雲端 tests/booking_rpc.sql PASS；套用後核對 RPC 12 個、users_total=1、active_users=1、測試殘留 0。
- 突變測試：移除售完檢查、允許 token 重用、略過私人團檢查、允許任何人取消，均被測試抓到。

## P3 LIFF 登入（已部署）

- 202610020004_app_sessions.sql：login_line_user、resolve_session、logout_session；session 只存 SHA-256，12 小時到期。
- supabase/functions/api：POST /auth/line 向 LINE 驗證 ID token（iss、aud、exp、sub），GET /me、POST /auth/logout。
- web/liff：LIFF 登入頁；GitHub Actions 只發布 web/liff 到 GitHub Pages。
- 公開 repo：github.com/cj2vum4/starfish-booking-system（乾淨歷史，不含 docs/evidence 與 docs/backups；
  完整本機歷史保留在 full-history-local 分支）。

## 可預約時段（已套用雲端並驗收）

- 202610020005_time_slots.sql：slot_rules 為每週開放區間（Asia/Taipei）：週一二四五 19–24、週六 9–24、週日 13–24。
- 每場 240 分鐘，整點開場且須於區間內結束（平日 19:00／20:00；週六 09:00–20:00；週日 13:00–20:00）。
- 同一時間只能一場：time_slots 以 exclusion constraint 禁止重疊；開團即佔住，解散釋出，成場轉 booked。
- Google 日曆有活動的時間不顯示有空：API 在列出時段與開團前即時呼叫 Google free/busy，
  查不到或出錯一律回 503，不提供也不保留任何時段。只存忙碌起訖，不存行程內容。
- 店家 admin_create_event 可開在區間外，但仍不可撞到日曆或其他場次。
- 0004、0005 已透過 SQL Editor 套用（內容取自 GitHub commit 3ed9eb4，SHA-256 與本機一致）；
  雲端 tests/sessions.sql、tests/slots.sql、tests/booking_rpc.sql 均 PASS；核對 20 張表、開放區間 6 筆、users=1、殘留 0。
- 測試以 UTC session 執行（與 Supabase 相同）；npm test 24 passed；突變測試均被抓到。

## Google 日曆連線（已驗證）

- 店家建立服務帳戶並以「僅查看空閒/忙碌」共用日曆；GOOGLE_SERVICE_ACCOUNT_JSON、GOOGLE_CALENDAR_ID 已存入 Supabase Secrets。
- api Edge Function 已透過 Dashboard 部署（程式取自 GitHub commit 91b0358，SHA-256 一致），Verify JWT 已關閉。
- GET /functions/v1/api/health/calendar 回傳 200 {"ok":true}：金鑰有效、Calendar API 已啟用、日曆已共用。

## P3 LIFF 實機登入通過

- LINE Login Channel 2011840025、LIFF 2011840025-6cuU9x8P（Endpoint 為 GitHub Pages），scopes openid、profile。
- Supabase Secrets 新增 LINE_LOGIN_CHANNEL_ID、ALLOWED_ORIGINS（https://cj2vum4.github.io）。
- 線上檢查：未登入 /me 401、允許來源 preflight 204、其他來源 403、偽造 ID token 401。
- 帳號持有人以手機 LINE 開啟 LIFF，顯示「你好」已登入。
- 資料庫：users_total=1（與加好友時同一筆，未重複）、active、暱稱已存、session 12 小時、登入 2 次同一人。
- 證據：docs/evidence/liff-login-live.jpg（本機，只含統計數字）。

## P4 開團畫面（已部署）

- 202610030006_group_views.sql：get_group、list_my_groups、preview_invite、list_active_games；私人團非成員看不到，
  只拿到邀請的人只看到摘要（時間、主揪、人數），看不到座位名字。
- API：GET /games、/me/groups、/groups/:id；POST /groups/:id/share-link、reserve、join、cancel；
  POST /seats/:id/leave；POST /invites/preview、/invites/claim（token 只放在 POST body，不進網址紀錄）。
- LIFF 單頁：首頁、選日期與時間、人數（依劇本限制）、劇本或店家推薦與偏好、備註、公開與否；
  揪團頁座位、分享到 LINE（shareTargetPicker，不可用時改用 line.me 分享）、幫朋友保留位子、退出、解散；邀請落地頁。
- 0006 已套用雲端並 PASS；api 已重新部署（commit e58089a，SHA-256 一致），新路由上線。
- 本機以模擬 LIFF 與 API 逐一操作所有畫面；LINE 暱稱含 HTML 時以純文字顯示。npm test 31 passed。

## 劇本目錄（已部署，57 本已匯入）

- 劇本唯一來源：GitHub cj2vum4/starfishlarp 的 scripts.js（window.SCRIPTS，57 本）。
- 202610030007_game_catalog.sql：admin_sync_games（僅店家、整批驗證、GitHub 移除者只停用不刪除）；
  價格可空（GitHub 無價格），成團時必須填價格（PRICE_REQUIRED）。
- API POST /admin/games/sync：只以 JSON 解析 scripts.js，不執行任何程式碼；人數區間取自 playersLabel（如 7-10人）。
- 開團流程改為：人數 → 該人數可玩的劇本（類型篩選、海報、時長、難度、介紹連結）→ 依劇本時長列出時間 → 備註。
- 長本（如 6 小時）自動只出現在可容納的時段（週末）；店家推薦先保留 4 小時。
- 0007 已上雲；api 已重新部署（commit 732a3fc）。雲端 game_catalog、slots、booking_rpc、group_views 測試均 PASS。
- 雲端測試改為在回滾交易中清空忙碌鏡像並跳過已有場次的日期，真實資料（13 筆忙碌時段、店家的揪團）未受影響。
- 2026-10-03 以 SQL Editor 從 GitHub scripts.js 首次匯入 57 本（與 admin_sync_games 相同的轉換與驗證規則）：
  active 57、範圍人數 2、無海報 5。
- 待辦：店家帳號尚未設為 admin（需店家自行執行 SQL）；設定後可在 LIFF 首頁按「從 GitHub 同步劇本」更新。
- npm test 35 passed；實際 57 本解析全數有效（5 人 6 本、6 人 27 本、7 人 17 本、8 人 6 本、9 人 2 本、10 人 3 本）。

## 劇本自動同步（已啟用並驗證）

- 202610030008_catalog_autosync.sql：system_sync_games（無 LINE 使用者，須帶 40 碼 commit，稽核來源 github:<commit>）。
- API POST /hooks/catalog-sync：以 X-Sync-Secret 比對 CATALOG_SYNC_SECRET（雜湊後定時比較），
  讀取該 commit 的 scripts.js（避免 raw.githubusercontent 對 main 的快取）。
- starfishlarp 新增 .github/workflows/sync-booking-catalog.yml（commit 86fc1b4）：push 到 main 且 scripts.js 變動時觸發。
- 0008 已上雲並 PASS；api 重新部署（commit d6ce3dc）；未設密碼前 hook 回 503（fail closed）。
- 店家已設定 CATALOG_SYNC_SECRET／BOOKING_SYNC_SECRET；2026-10-03 12:53 手動執行 workflow 成功，
  稽核紀錄來源 github:35e0aa4…，同步 57 本、停用 0 本。
- 店家 LINE Login Channel 已 Publish，朋友可開啟邀請連結。

## 店家確認成團與寫入 Google 日曆（已啟用並驗證）

- 202610030009_confirm_and_calendar.sql：確認時依劇本時長延長（須不撞場次與日曆）或縮短保留時段；
  驗證人數、場地、DM、價格；event_calendar_payload、mark_event_calendar_synced、admin_list_groups。
- API：GET /admin/groups、POST /admin/groups/:id/confirm（價格以元輸入）、POST /admin/events/:id/calendar（重試）。
- 先在資料庫成團，再寫 Google 日曆；Google 事件 ID 由場次 ID 推導，重試不重複，409 視為已寫入。
- 只寫入專用店家日曆（GOOGLE_EVENTS_CALENDAR_ID），從不寫入店家主日曆。
- LIFF：店家首頁「近期揪團」、揪團頁「店家確認成團」表單、成團後顯示場地／DM／價格與日曆狀態。
- npm test 41 passed；模擬環境操作含日曆寫入失敗後重試。
- 0009 已上雲；雲端 confirm、booking_rpc、game_catalog、slots 測試 PASS；api 重新部署（commit 6944d8a）。
- 店家已建立「海星劇本殺預約」日曆並設定 GOOGLE_EVENTS_CALENDAR_ID；實測成團後已出現在 Google 日曆。
- 確認成團預設：每人 400 元、DM「海星」、場地下拉（南港／北車／新竹交大／自選場地）。

## Outlook 行事曆忙碌時間（已啟用）

- API 讀取 BUSY_ICS_URLS 內的已發布 .ics（Outlook），與 Google free/busy 合併後寫入忙碌鏡像；只存起訖。
- 規則：BUSY 與 TENTATIVE 視為忙碌；FREE、TRANSPARENT、CANCELLED 略過；展開 DAILY／WEEKLY／MONTHLY／YEARLY
  （INTERVAL、COUNT、UNTIL、BYDAY 含 -1MO、BYMONTHDAY），處理 EXDATE 與 RECURRENCE-ID；不支援的規則 fail closed。
- 下載結果暫存 5 分鐘；讀不到時列時段與開團一律 503。
- 以店家實際 Outlook 檔驗證：224 筆、60 天內 3 筆忙碌，與另一種計算交叉核對一致（未輸出任何行程內容）。
- npm test 47 passed；api 已重新部署（commit 46a8e88），店家已設定 BUSY_ICS_URLS，health 回 publishedCalendars=1。
- Google 預約頁勾選的「日历」即此 Outlook 行事曆；店家決定不需「至少提前 4 小時」。

## 取消已成團的場次（已部署）

- 202610030010_cancel_event.sql：admin_cancel_event（僅店家；場次、揪團、座位、報名、邀請一併取消；時段釋出；
  未付款分攤作廢、已付款回報需退款；可重複呼叫）；取消原因與時間保存；成員仍可看到取消與原因。
- API POST /admin/events/:id/cancel；之後刪除店家日曆上的 Google 行程（404/410 視為已刪除），失敗可由
  POST /admin/events/:id/calendar 重試。
- LIFF：已成團頁「取消這場」（可填原因）、取消後顯示原因與日曆狀態、「重試刪除 Google 日曆行程」。
- 新增 tests/liff.test.mjs：每次 npm test 檢查 LIFF 頁面程式可被解析（本次開發中曾抓到一個換行字元錯誤）。
- npm test 51 passed；0010 已上雲，雲端 cancel_event、group_views、confirm 測試 PASS；api 重新部署（commit 7f9b09c）。

## LINE 通知（程式完成，待發行 Channel access token）

- 202610030011_notifications.sql：outbox——觸發器在同一交易內寫入 notification_logs（成功才通知、失敗不通知）：
  新揪團→店家；有人加入→主揪；滿團→店家；成團→全體成員（場地、DM、價格）；店家取消→全體（含原因）；主揪解散→其他成員。
- claim_notifications（skip locked、2 分鐘鎖定、超過 1 天視為過期不送）、complete_notification（1/2/4/8 分鐘退避、5 次後放棄）。
- API：成功的 POST 之後於背景送出（EdgeRuntime.waitUntil），LINE push 帶 X-Line-Retry-Key 防重複；
  封鎖者不送、4xx 放棄、429/5xx 重試。通知連結 ?group=<id> 直接開啟揪團頁。
- npm test 55 passed；0011 已上雲，雲端 notifications、booking_rpc 測試 PASS；api 重新部署（commit 63cd244）。
- 店家已設定 LINE_CHANNEL_ACCESS_TOKEN；實際收訊待店家稍後實測。

## 缺人場次與公開／私人切換（程式完成）

- 202610030012_public_groups.sql：set_group_visibility（僅主揪、僅招募中）、list_public_groups（公開、招募中、有空位、未開始；不含成員名字）。
- API：GET /groups/public、POST /groups/:id/visibility。
- LIFF：首頁「看缺人場次」、缺人場次列表、非成員看公開團可「加入這團」、主揪「改為公開招募／改為只限收到連結的人」。
- 圖文選單連結：?view=open（缺人場次）、?view=create（我要開團）、無參數（首頁／我的揪團）。
- npm test 57 passed；0012 已上雲，雲端 public_groups 測試 PASS；LIFF 頁已發布。

## 圖文選單（已上線）

- （v1，已由 v2 取代）web/liff/richmenu.jpg（2500×843，依 starfishlarp 深色主視覺：金 #c8a056／#ecd08a、深褐底、海星徽章浮水印），
  產生器 scripts/richmenu_image.py。
- API POST /hooks/richmenu-setup（X-Sync-Secret 保護）：建立選單、上傳圖片、設為預設、移除舊版同名選單。
  三格連結：?view=create、?view=open、首頁。
- npm test 59 passed；api 重新部署（commit d62883a，含缺人場次與公開切換）。
- 2026-10-03 執行 /hooks/richmenu-setup：建立 richmenu-7f69f3fa71fcb0eaba33c63e83034c0f 並設為預設（取代 0 個舊版）。

## P6 正式資料庫同時搶位實測（通過）

- 0013、0014：selftest_targets_ok／selftest_targets 只允許測試標記資料（LINE ID Ufeedfacefeedface…、劇本 qa-stress-*），
  測試玩家不產生任何 LINE 通知；/hooks/selftest-race 以 X-Sync-Secret 保護。
- 2026-10-03 於正式資料庫：scripts/selftest/race_setup.sql 建立剩 1 席的測試場次與 20 位測試玩家。
- 20 個請求同時搶最後 1 席：成功 1、SOLD_OUT 19；場次 2/2 席，未超賣。
- 19 個請求同時開同一時段（2027-03-06 10:00）：成功 1、SLOT_UNAVAILABLE 18；只有 1 個佔用時段。
- 期間測試相關通知 0 則；race_cleanup.sql 清除後測試玩家 0、測試劇本 0，真實使用者 3、劇本 57 不受影響。

## 滿團通知全員與加好友提示（已上線）

- 0015：滿團時除主揪（已在加入通知註明滿團）與店家外，所有有 LINE 帳號的成員都收到「已滿團」。
- LIFF：以 liff.getFriendship() 檢查，未加海星 OA 好友者在頁首看到「加入好友才收得到通知」與一鍵加入（@825gdzws）；
  加入後回到頁面即隱藏。LINE 只允許傳訊給好友，這是唯一合規做法。
- 實測資料：3 位使用者中 2 位只用 LIFF 登入未加好友；已有 1 則新揪團通知成功送達店家。
- 0015 已上雲、雲端 notifications 測試 PASS；api 重新部署（commit 2000a2b）。
- 建議店家把 LIFF Add friend option 改為 On (Aggressive)，新玩家首次登入即被引導加好友。

## P9 玩家遊戲紀錄（已上線）

- 0016：admin_event_participants、admin_complete_event（開始後才能結束、預設全員出席、缺席者不入紀錄、可重複呼叫）、
  list_my_history、my_played_games、group_played_games（僅店家與主揪）；待記錄出席的場次在店家列表保留 14 天。
- API：GET /me/history、/groups/:id/played、/admin/events/:id/participants；POST /admin/events/:id/complete；/games 附 playedGameIds。
- LIFF：首頁「我的遊戲紀錄」；開團時自己玩過的劇本標「你玩過」並排到最後；店家確認成團的選項標「團內 N 人玩過」、未玩過的排前面；
  場次開始後店家頁出現「場次結束：記錄出席」。
- npm test 63 passed；模擬環境操作含出席記錄；0016 已上雲且雲端 history 測試 PASS；api 重新部署（commit f967726）。

## P10 店家後台與 Google Sheets 匯出（已部署，待店家設定試算表）

- 0017：admin_report（場次、出席、玩家累計；排除自測資料；僅店家）。
- API：GET /admin/report（預設最近 30 天到未來 60 天）、POST /admin/sheets/export（單向整份覆寫「場次／出席／玩家」，
  缺分頁自動建立，RAW 寫入避免公式注入；未共用回 SHEET_NOT_SHARED）。
- LIFF：店家管理區「店家後台：場次總覽與匯出」頁。
- npm test 67 passed；0017 已上雲且雲端 report 測試 PASS；api 重新部署（commit 35dc7b1）。
- 待辦：店家啟用 Google Sheets API、建立試算表並共用給服務帳戶（編輯者），設定 GOOGLE_SHEET_ID。

## P11 安全檢查（完成）

- 詳見 docs/SECURITY.md。正式資料庫：20 張表全開 RLS、API 角色無任何表／序列權限、無對外可執行函式（0018 收回內建
  rls_auto_enable，event trigger 自動開 RLS 仍正常）；Security Advisor 0 errors，警告已處理。
- 公開 repo 與完整歷史掃描無秘密與真實 LINE userId。
- 列時段沿用 60 秒內涵蓋相同區間的日曆同步，避免灌請求耗盡 Google 配額；開團一律即時查詢。npm test 68 passed。

## P12 試營運準備

- docs/PLAYER_GUIDE.md：招募訊息、玩家使用說明（LINE 訊息版）、常見問題、店家試營運須知。
- 店家首次匯出失敗：匯出範圍 455 天超過 admin_report 原本 400 天上限（INVALID_RANGE）。0019 放寬為 800 天並以實際匯出範圍測試，
  雲端 report 測試 PASS；店家後台「即將進行」不再計入已取消場次。店家啟用 Sheets API 後匯出成功。
- 匯出改為區分 SHEETS_API_DISABLED／SHEET_NOT_SHARED／SHEET_NOT_FOUND，失敗時店家頁面顯示服務帳戶、專案與試算表 ID（GET /admin/google-account，僅店家）。
- 店家已確認 LINE OA 回應設定「聊天」與 Webhook 皆開啟。

## 開團／加入／認領須先加 OA 好友（已上線）

- 0020：user_line_identity、mark_user_followed（僅 service_role；不改 friendship_event_at，之後的封鎖 webhook 仍會生效）。
- API：POST /groups、/groups/:id/join、/invites/claim 先檢查好友；資料庫沒有 active 紀錄時即時呼叫 LINE profile API，
  200 補記為好友並放行，404 回 403 NOT_FRIEND；LINE 連不上時放行。瀏覽與預覽邀請不受限。
- LIFF：按「確認開團」「加入這團」「認領這個位子」前先問 liff.getFriendship()；未加好友跳出加好友面板，
  加完回到頁面自動繼續原本的動作（或按「我加好了，繼續」）；後端回 NOT_FRIEND 時也跳同一面板。
- npm test 74 passed；0020 已上雲且雲端 friend_gate 測試 PASS；api 重新部署（commit 064c4e9，SHA-256 77d24053…f356 與 GitHub 一致）；
  LIFF 頁已上線。
- 待店家：LINE Login channel 的 LIFF「Add friend option」改為 On (Aggressive)，並確認 Linked OA 為 @825gdzws。

## 圖文選單 v2：新玩家／老玩家兩組六格（已上線，2026-10-05）

- 與店家討論後定案：劇本預約與我的揪團合併；身分以 LINE 為準；補登只記錄不給點、改發老玩家回歸禮（綁定時發）；兌換當面；新舊玩家看不同選單。
- 新玩家（預設）：認識海星（主持人資訊）、劇本介紹（網站劇本總覽）、劇本預約（LIFF 首頁＝開團＋我的揪團）、缺人場次、新手指南、我是老玩家。
- 老玩家：劇本預約、缺人場次、玩本記錄（我的遊戲紀錄＋網站填寫）、會員卡・兌換、劇本介紹、榮譽牆。
- 0021 member_menu_line_ids：有出席紀錄的玩家（排除自測）。選單設定時與店家「記錄出席」後，以 bulk link 換成老玩家選單。
- LIFF：新增 #/guide、#/veteran、#/card（後兩者為第 1 階段說明頁，第 2 階段做綁定與會員卡時換成正式功能，選單網址不變）；
  ?view=create&game=<scripts.js id> 預選劇本。
- starfishlarp：booking.js 在 57 個劇本頁加「📅 預約這本」（commit 4d4be16）。
- 圖片 scripts/richmenu_image.py → web/liff/richmenu-new.jpg、richmenu-member.jpg（2500×1686）。
- npm test 77 passed；0021 已上雲且雲端 member_menu 測試 PASS；api 重新部署（commit c2d1323，SHA-256 fa106330…8179 與 GitHub 一致）；
  /hooks/richmenu-setup：新玩家 richmenu-cf8b578e…、老玩家 richmenu-8c98d3ab…，取代舊選單 1 個，目前 0 位老玩家。
- 下一階段：老玩家綁定（LINE ↔ 玩本記錄歸戶名，店家核准）＋回歸禮、會員卡讀取集點系統；之後 LINE 版玩本記錄與補登規則。

## 第 2 階段：老玩家綁定、回歸禮、會員卡（已上線，2026-10-05）

- 0022 player_bindings＋RPC（申請、店家核准／不通過、每個名字只綁一個 LINE、回歸禮結果、通知店家與玩家）；
  老玩家選單也給已核准綁定者。0023：新表需明確授權 service_role（Supabase 新表不再預設授權；本機測試環境已同步此行為）。
- API：GET /records/names、GET|POST /me/binding（含會員卡與獎勵，讀網站 Apps Script ?action=summary，快取 60 秒）、
  GET /admin/bindings、POST /admin/bindings/:id/approve|reject|bonus。回歸禮 50 點：核准時呼叫 Apps Script grant_bonus
  （PLAY_RECORD_SECRET＝指令碼屬性 BOOKING_SECRET），失敗可由店家重試，玩家下次開會員卡也會自動重試。
- starfishlarp Apps Script（commit c32d11a）：grant_bonus 驗證密碼、LockService、去重鍵 return-bonus|歸戶名（含作廢也不重發）、
  資格「加入日期」早於設定「回歸禮資格日」（預設 2026/10/06）、帳本來源 LINE 且日期留空（不算本月排行），寫入後重算。
  以模擬試算表驗證：密碼、驗證、只發一次、資格日、重算後保留。
- LIFF：#/veteran（搜尋並選名字、備註其他名字）、#/card（探員編號、餘額、獎勵可兌換標示）、#/bindings（店家審核）；以模擬資料在手機尺寸檢視過。
- npm test 83 passed；雲端 player_binding、member_menu 測試 PASS；api 部署（commit 4967ac8，SHA-256 f60df3af…069d 與 GitHub 一致）。
- 店家已更新 Apps Script 並設定兩邊密碼。線上確認：錯誤密碼回 INVALID_SECRET；正確密碼＋不存在名字回 NAME_NOT_FOUND（未寫入）；點數總覽 53 位玩家。
- 待實測：真人老玩家申請 → 店家核准 → 會員卡多 50 點。
- 下一階段（第 3 階段）：LINE 版玩本記錄（身分取自 LINE、場次結束後通知填寫、日期劇本帶入）與補登規則（上線前的遊玩日期只記錄不給點、不改首探）。

## 進度盤點更新（2026-10-05）

- 店家本次回報「老玩家綁定 LINE OA 已測試成功」：綁定本身改列真人驗收通過，取代上方第 2 階段的綁定待實測狀態。
- 本次回報未逐項確認回歸禮 50 點入帳、會員卡餘額、老玩家選單切換、綁定申請／結果通知；這些項目仍保留待確認，不以綁定成功推定全部通過。
- 依聊天「Update aggressive channel option」（2026-10-05）完成紀錄：LINE Login channel 2011840025 的 Add friend option 已為 On (aggressive)；Linked OA 原本空白，已設為 @825gdzws／海星劇本殺並儲存，先前相關待設定項目結案。
- 核心預約、日曆整合、缺人場次、新舊玩家選單、會員卡、店家後台與報表均已有上線紀錄；第 3 階段 LINE 版玩本記錄與補登規則仍待實作。
- 後續重點：補齊真人通知／登入驗收、決定過期揪團處理、確認第 3 階段上線日與回歸禮資格日、更新玩家說明，再進行 20–50 人／10 團／5 場成團的試營運。
- 本次僅盤點並更新文件，未重新查詢正式資料庫、執行測試或部署；既有使用者與綁定數量是先前查詢快照，不代表本次綁定後的即時數字。

## 第 3 階段：LINE 版玩本記錄與補登規則（已上線，2026-10-06）

- 0025 review_context：games.review_key（對應網站劇本名）、line_record_accounts（LINE 帳號 ↔ 玩本歸戶名，一名一帳號）、
  my_review_context（以出席紀錄為準，日期、劇本、身分不由前端提供）、my_manual_review_context（補登，不可填未來日期）、
  記錄出席後觸發「填寫玩本心得」通知（自測帳號除外）；已綁定玩本名的帳號不能再核准另一個名字（IDENTITY_MERGE_REQUIRED，由店家合併）。
- API：GET|POST /me/reviews/:eventId、POST /me/records（補登）；送 Apps Script action=line_record，同一場重送不重複寫入。
- LIFF：遊戲紀錄每場有「填寫心得」，另有「補登玩本記錄」；通知連結 ?review=<eventId>。
- starfishlarp Apps Script：submitLineRecord_（密碼、LockService、「LINE身分」分頁、同名新玩家加識別碼不繼承老玩家點數）、
  設定「LINE上線日」：遊玩日在上線日前、上線後才填 → 0 點、不佔首探／新手好運／介紹人／互動點數。
- npm test 92 passed；starfishlarp tests/run.sh 172 passed（commit 2bc1179 已推）。
- 雲端：SQL Editor 套用 0025（SHA-256 5cdb54e3…a404 與本機一致）Success；tests/review_context.sql、tests/player_binding.sql 皆 PASS；
  事後核對 users 6、player_bindings 1、測試殘留 0、calendar_busy 30（真實資料未變）。
- api 部署 commit 8bc4531（SHA-256 bb5c784f…dbd5，重新載入後雲端與 GitHub 一致）；/health/records ok（52 位玩家）、未登入呼叫 /me/reviews 回 401。
- 店家已部署新版 Apps Script，並在「設定」新增 LINE上線日＝2026/10/06；線上以錯誤密碼呼叫 line_record 回 INVALID_SECRET（未寫入）。
- LIFF 頁已發布（push main，Pages 上可見補登按鈕）。
- 待真人實測：補登一筆（上線日前的場次應 0 點）、店家記錄出席後收到「填寫玩本心得」通知並送出、會員卡點數更新。

## 心得改為背景寫入、LIFF 顯示我的心得（已上線，2026-10-06）

- 店家實測：讀取超過 10 秒、送出超過 30 秒（實際已寫入，line_record_accounts=1），LIFF 看不到剛填的紀錄。
  原因：Apps Script 每次寫入都重算全部玩家點數（15–30 秒）；summary 讀取實測 2–60 秒；LIFF 遊戲紀錄只列店家記錄的出席。
- 0026 record_submissions：心得先排入佇列，POST 立即回 202；送出後與查看「我的心得」時在背景寫入 Apps Script，
  暫時錯誤依 2^n 分鐘重試（最多 6 次），身分衝突等永久錯誤停止並顯示；失敗的可重送。
- GET /me/records：歸戶名＋我在 LINE 填的心得（只查資料庫）；補登表單改用它，不再等點數總覽。
- 會員卡：有存檔副本就先顯示（標示「點數更新中」），背景再讀 Apps Script。
- npm test 96 passed；雲端 0026（SHA-256 167dd621…faf2e）Success、tests/record_submissions.sql PASS；
  api 部署 commit 5bf9a3a（SHA-256 7ed5a8eb…ce15，雲端一致）；LIFF 已發布。
- 本次之前用舊流程送出的那 1 筆不在新清單內（舊流程沒有留存內容），但已寫入網站玩本記錄。

## 移除 LINE 心得與補登，改回網站玩後問卷（2026-10-06）

- 店家決定：LINE 補登沒有劇本角色選單、又與網站玩後問卷重疊，不需要。0027 移除 record_submissions 佇列與
  my_review_context、my_manual_review_context、save_record_account；api 移除 /me/reviews、/me/records；
  LIFF 遊戲紀錄頁恢復「填寫玩本記錄」連到網站。舊通知連結 ?review= 導到遊戲紀錄頁。
- 保留：出席後的 LINE 提醒（改為連到網站問卷）、LINE上線日＝2026/10/06（店家決定保留，網站問卷補填也適用）、會員卡先顯示存檔副本。
- 移除前確認佇列 0 筆、review_reminder 通知 0 筆。

## 玩後問卷改走現場 QR code＋老玩家選單、補登 7 天寬限（2026-10-06）

- 店家：劇本結束後現場給 QR code，LINE 不需要玩後通知；要有圖文選單讓玩家隨時填。
  0028 移除 review_reminder 觸發器；老玩家選單第 3 格「玩本記錄」改為「玩後問卷・填心得拿點數」，直接開網站問卷（新玩家選單不變）。
- 補登規則改為：LINE上線日後送出、送出日比遊玩日晚超過「補登寬限天數」（預設 7 個日曆天）才只記錄不給點。
  starfishlarp 一併移除 line_record；tests/run.sh 169 passed。npm test 91 passed。
- api 部署 commit 8c35e98（SHA-256 8b942ade…c5bc，雲端一致）；/hooks/richmenu-setup：新玩家 richmenu-2d474a9c…、老玩家 richmenu-3261c554…，連結 1 位老玩家，取代舊選單 2 個。
- 雲端：0027、0028 已套用（店家在 SQL Editor 確認執行）；review_reminder 觸發器 0、tests/review_context.sql PASS、users 6。
- 店家已部署新版 Apps Script：line_record 不再存在（送出被當一般問卷、缺名字擋下未寫入），點數總覽正常。

## 過期揪團自動取消（2026-10-06）

- 店家決定：開場時間到了還沒成團就直接取消。0029 expire_stale_groups()：招募中／待確認且 desired_start_at 已過 → 取消、
  釋出座位與時段、撤銷邀請、寫稽核；以交易內旗標讓狀態觸發器不發「揪團解散」通知（主揪自己解散仍照舊通知）。
- api 在 /groups、/me/groups、/admin/groups、/invites 路由前先呼叫（失敗不擋請求），不需 pg_cron。
- npm test 93 passed（含 tests/expire_groups.sql）。
- 雲端：0029（SHA-256 1e8ab0ab…8b44）Success、tests/expire_groups.sql PASS；api 部署 commit 273682e（SHA-256 209ba61d…59e3，雲端一致）。
  上線後第一次呼叫即取消 10/4 16:00 那團（audit group.expire 1 筆）；之後的招募中揪團未受影響。

## 點數總覽改由 Supabase 提供讀取（2026-10-06）

- 實測：Apps Script ?action=summary 有快取 1.1 秒、快取過期約 10 秒（每 10 分鐘一次）；榮譽牆的玩本記錄走 Google 發布 CSV（約 1 秒，不經 Apps Script）。
- api：GET /public/records（任何來源、Cache-Control public max-age=30）回傳 play_record_snapshot 裡完整的公開總覽；
  副本超過 5 分鐘就先回副本、背景向 Apps Script 更新。POST /hooks/records-changed（X-Play-Record-Secret＝PLAY_RECORD_SECRET）由 Apps Script 重算後呼叫，背景更新副本。
  副本改存完整 payload（含 quests、rules、interactions 等）；會員卡副本可用 5 分鐘。
- starfishlarp：play-record-config.js 新增 starfishFetchSummary（4 秒逾時），points.js、reviews.js、play-record.js 先讀副本、失敗再走 JSONP；
  Apps Script 重算後 notifyBookingSystem_()（需店家授權「連線到外部服務」，失敗不影響記點）。
- npm test 97 passed；starfishlarp tests/run.sh 174 passed。
- api 部署 commit ba79a29（SHA-256 2bc7eac4…c2d0，雲端一致）；/public/records 首次 5.7 秒（補完整副本）、之後約 0.3 秒；/hooks/records-changed 無密碼回 401。
- 店家已更新 Apps Script 並授權「連線到外部服務」、執行 setupAll：副本 updatedAt 變為 10:41:46Z（與 Apps Script 相同），期間沒有網站讀取觸發背景更新，判定為重算後的通知生效。
  網站榮譽牆實測：public/records 312 ms，未呼叫 Apps Script。

## 老玩家畫面等待時間（2026-10-07）

- 店家回報老玩家進畫面要等很久。實測 api 約 0.3 秒（冷啟動 1.8 秒）、LIFF 頁 0.3–0.6 秒，慢在等 Apps Script：
  「我是老玩家」的名單在副本超過 10 分鐘時同步等 Apps Script（1–10 秒，失敗重試最久約 50 秒）；
  會員卡在回歸禮未入帳時先等 Apps Script 發點才回應。
- 改為先用副本回應、背景更新名單；回歸禮在回應後背景補發（會員卡顯示「處理中」）。
  LIFF 啟動時，檢查登入與 LINE 初始化同時進行（每次點選單都是新開頁面）。npm test 104 passed。

## 預約畫面劇本海報修復（2026-10-07）

- 店家回報預約畫面劇本都沒有海報。原因：網站 scripts.js 的 poster 改成站內相對路徑（img/劇本/...webp），
  劇本同步只收 https:// 開頭，57 本 image_url 全為空。改為相對路徑以網站網址補全（逐段編碼，擋 ..、/ 開頭、含 : ? # \ 的路徑）；
  57 張海報網址實測皆 200。npm test 103 passed。
- api 部署 commit 213a206（SHA-256 532fb82a…79dd，雲端一致）；重新同步劇本後資料庫 57/57 本有海報。

## 開團選場地、分享／複製揪團訊息（2026-10-07）

- 店家需求：分享到群組時顯示日期、時間、劇本、價格、人數（男女）、地址＋導航、劇本介紹、劇本影片、群組連結；要能只複製。
  店家定案：場地由主揪開團時選（南港／北車／新竹交大／自選），成團前可改，店家確認成團時沿用。
- 0031：groups.venue（預設南港）、games.video_url（劇本同步帶 scripts.js 的 youtube，只收 https）、create_group 加 p_venue、
  set_group_venue（主揪、成團前）、_sf_group_summary 加場地與劇本人數標示／介紹／影片／價格。
- api：POST /groups 收 venue（1–60 字，預設南港）、POST /groups/:id/venue。
- LIFF：開團第 4 步「在哪裡玩？」；揪團頁顯示地點、主揪可「更改場地」；「分享到 LINE」「複製邀請訊息」用新格式；
  店家確認成團時預選主揪的場地。地址與導航：南港車站附近、台北車站附近、新竹交大工五 117（活動地點／機車停車／汽車停車三個導航）。
- npm test 102 passed（含 tests/group_venue.sql）。
- 雲端：0031（SHA-256 f6a2b365…b8d5，店家確認執行）、tests/group_venue.sql PASS；api 部署 commit 7d04c91（SHA-256 e8cfa01a…ccf8，雲端一致）；LIFF 已發布；
  劇本重新同步 57 本，21 本有影片（北國之春有、王座沒有）；既有揪團場地預設南港。
- 2026-10-07 店家手機實測通過：自選地點、複製邀請訊息格式、改成新竹交大後三個導航連結、解散測試團。

## 預約範圍 6 個月、LINE 玩後問卷帶名字與新玩家自動綁定（2026-10-06）

- 店家回報：玩家無法預約 2 個月後。原因：LIFF 只抓 21 天時段（api 每次最多 31 天）。
  店家定案最遠 6 個月：api BOOKING_HORIZON_MS＝183 天（/slots 截到 6 個月、POST /groups 超過回 TOO_FAR_AHEAD）；
  LIFF 選時間改為一次一個月，「‹ 上個月／下個月 ›」切換。
- 店家定案「自動帶名字＋新玩家自動綁定」：0030 claim_record_name（全新名字直接綁到 LINE，一個 LINE 一個名字、一個名字一個 LINE；
  綁定審核中不可取；不分大小寫）；api GET /me/survey、POST /me/survey/name（名字已在玩本記錄 → 409 NAME_EXISTS，引導老玩家綁定）。
  LIFF #/survey：已綁定 → 直接開網站問卷並帶 ?name=；審核中 → 用申請的名字；第一次 → 取名字（預填 LINE 名稱）。
  老玩家選單「玩後問卷」改連 LIFF ?view=survey。starfishlarp play-record.js 支援 ?name=（唯讀）。
- 已知限制：玩本記錄的「別名」不在公開總覽裡，新玩家若取到某位老玩家的別名，記錄會被算到那位老玩家（機率低）。
- 店家現場 QR code 若想自動帶名字，可改用 https://liff.line.me/2011840025-6cuU9x8P?view=survey（需在 LINE 開啟）。
- npm test 101 passed；starfishlarp tests/run.sh 174 passed。
- 雲端：0030（SHA-256 494fe570…4925）Success、tests/claim_record_name.sql PASS；api 部署 commit 09792a7（SHA-256 c0e1f17e…b071，雲端一致）；
  LIFF 已發布；/hooks/richmenu-setup：新玩家 richmenu-c3b5b2e5…、老玩家 richmenu-2f256534…，連結 2 位老玩家。網站問卷 ?name= 實測帶入並唯讀。

## 真人實測回報（2026-10-06）

- 店家回報：老玩家回饋（綁定、回歸禮）與各類 LINE 通知都實測正常 → P7 完成，第 2 階段綁定／回歸禮驗收完成。
- Apps Script 執行紀錄：setupAll 12.9 秒；重算通知後 api 拉取 doGet 5.0 秒、有快取的 doGet 0.4–0.7 秒。
  5:49 的三筆 doPost（0.5–1 秒）是部署驗證用的不完整請求（未寫入、未重算），不代表問卷送出時間；真實送出耗時待有玩家送出後再看。

## 尚待實測

- P3：外部瀏覽器登入已由店家實測成功（2026-10-06）；session 過期自動重新登入待觀察。
- 問卷送出耗時：等第一筆真實 doPost，再決定是否略過每次的分頁檢查（預估省 2–4 秒）或改背景重算。
- P12：20–50 位真人玩家、10 個揪團、5 場成團。

## 已留存證據

- docs/evidence/database-tests.png
- docs/evidence/webhook-deployed.png
- docs/evidence/secret-handoff.png（空白 Value，無秘密值）
- docs/evidence/line-verify-success.png
- docs/evidence/line-webhook-enabled.png
- docs/evidence/live-follow-test.png（只含統計數量，不含 LINE userId）
- docs/evidence/identity-regression-after-p2.jpg、booking-core-tests.jpg、booking-core-post-check.jpg
- docs/evidence/booking-rpc-tests.jpg、booking-rpc-post-check.jpg

目前 Supabase 已連至舊的 cj2vum4/starfishlarp repository；本次沒有修改、推送、
解除連結或更換該 repo。下一階段再處理獨立預約系統的 GitHub 管理方式。
