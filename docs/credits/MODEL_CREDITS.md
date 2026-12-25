# Bio3D Lab ｜ カワセミの3Dモデルの出典と利用条件

静止モデルには以下の条件が適用されます。動くモデルの利用条件は別項を参照してください。

## R2O　Reference-to-One カワセミ3Dデジタル標本

NIBB-CU Hackathon 2025 コンテスト運営チーム（新谷正嶺） ／ [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) ／ [公式参考実装](https://sites.google.com/view/nibb-chubu-university-hackatho/Advanced-category-Official-Reference-Implementation-Reference-to-One)

9枚の写真を参考に1枚の画像を作り、TRELLIS.2で立体化。固定視点の画像は視点と照明を設定し縮小。

参考にした9枚（[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)）：[R01：renshuchu](https://www.inaturalist.org/photos/350405908)、[R02：renshuchu](https://www.inaturalist.org/photos/350405910)、[R03：leaf0605](https://www.inaturalist.org/photos/368458609)、[R04：nikhilrr](https://www.inaturalist.org/photos/413185885)、[R05：peter_reynolds](https://www.inaturalist.org/photos/453244685)、[R06：leaf0605](https://www.inaturalist.org/photos/462123097)、[R07：leaf0605](https://www.inaturalist.org/photos/462124365)、[R08：leaf0605](https://www.inaturalist.org/photos/462893567)、[R09：renshuchu](https://www.inaturalist.org/photos/464408672)。

## R19　横顔と体の厚みから形を見直した静止モデル

新谷正嶺（Seine A. Shintani） ／ [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/)（自作部分）

R2Oと写真を参考に再構築。横顔・背・尾羽の写真から色や模様を加工。枝で隠れた足などは推定。

横顔を作るのに使った写真 R06 とよく似ていても、正面の形や見えない足まで確かめたことにはなりません。

iNaturalist掲載。以下は[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)の写真です。数字を押すと元の写真を開けます。

- 横顔と体側：葉子（leaf0605）[462123097（R06）](https://www.inaturalist.org/photos/462123097)。背と尾羽：同 [111276907](https://www.inaturalist.org/photos/111276907)。この2枚から色と羽模様を取り出して加工しました。

- 正面と背面：renshuchu [340618421](https://www.inaturalist.org/photos/340618421)、葉子 [111276913](https://www.inaturalist.org/photos/111276913)。

- 足と爪：葉子 [462124365](https://www.inaturalist.org/photos/462124365)、[462893567](https://www.inaturalist.org/photos/462893567)、renshuchu [350405910](https://www.inaturalist.org/photos/350405910)。

## 成鳥4動作 ・ v1.0

# カワセミ成鳥の動く3Dモデル：飛行と枝上の4動作 / Animated Common Kingfisher (Alcedo atthis): Four Motions for 3D Observation

Seine A. Shintani & NIBB-CU Bio3D Hackathon Organizing Team (2026), v1.0. https://doi.org/10.5281/zenodo.25585324

制作と記録　Seine A. Shintani（新谷正嶺）  
制作・連絡担当 / Contact: [Seine A. Shintani](https://orcid.org/0000-0002-1084-2549), Chubu University  
展示企画　NIBB-CU Bio3D Hackathon Organizing Team

2025年の静止モデルと2026年の動作モデルの制作を経て、上昇飛行（R48）の翼を設計し、3つの動作（R49）へ展開しました。翼端は独自の曲線で作り、肩・肘・手首の動きや羽のたわみを組み合わせています。水平飛行は胴を寝かせ、ホバリングは尾を開いて視線を下へ向けます。枝上では畳んだ翼を固定し、向きを変えた頭をいったん止めます。造形と時間配分には仮定が含まれます。プログラム作成、検査と記録にOpenAI ChatGPTとCodexを使用しました。

Model development and documentation by Seine A. Shintani. Exhibition project by the NIBB-CU Bio3D Hackathon Organizing Team. The three additional in-place adult displays use the R48 flight-feather design. Wing motion, tail spread and head turns are illustrative. Programming, testing and documentation were assisted by OpenAI ChatGPT and Codex.

## 水平飛行・ホバリング・枝上の見回しの姿勢資料　/　Pose references

下記は保存時の記録です。見える姿勢や配色を見比べ、角度と動作を独自に設定しました。今回の参照作業から新しい画素、輪郭、動画のコマ、音声、姿勢座標列を取り込んでいません。谷崎氏の写真の旧版での使用は下記参照。図鑑等で表示するときはモデルと一緒にこの出典を案内してください。

Observation only for R49. Terms are as recorded in the project ledger. No new images, traced outlines or video samples were added. Earlier uses of the same material are described separately.

 - H1　Prasan Shrestha [Shrestha_flight](https://commons.wikimedia.org/wiki/File:Common_kingfisher_in_flight.jpg)　[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
 - H2　Aiken Lau [380105447](https://www.inaturalist.org/photos/380105447)　[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
 - H3　Aiken Lau [380105514](https://www.inaturalist.org/photos/380105514)　[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
 - H4　Aiken Lau [380105623](https://www.inaturalist.org/photos/380105623)　[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
 - V1　Tony French [French_hover](https://commons.wikimedia.org/wiki/File:Kingfisher_hovering.jpg)　[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
 - V2　Joefrei [Joefrei_hover](https://commons.wikimedia.org/wiki/File:Ein_Eisvogel_im_Schwebflug.jpg)　[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
 - B1　Aiken Lau [380156070](https://www.inaturalist.org/photos/380156070)　[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
 - B2　Aiken Lau [380105674](https://www.inaturalist.org/photos/380105674)　[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
 - B3　Aiken Lau [380105483](https://www.inaturalist.org/photos/380105483)　[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
 - B4　葉子 [177022473](https://www.inaturalist.org/photos/177022473)　[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
 - B5　谷崎かおる [J06](https://commons.wikimedia.org/wiki/File:Common_kingfisher_in_Japan,_January_2019_-_谷崎7303.jpg)　PD（作者提供）
 - B6　Alexis Lours [perched](https://commons.wikimedia.org/wiki/File:Kingfisher_2025_09_28_01.webm)　[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## 継承した素材と形状の出典　/　Inherited sources

- 谷崎かおる（Kaoru Tanizaki）[谷崎7303.jpg](https://commons.wikimedia.org/wiki/File:Common_kingfisher_in_Japan,_January_2019_-_谷崎7303.jpg)　Commonsの保存記録で著作者によるPD提供。旧版で嘴と畳んだ翼を切り出し、色調と配置を調整。Recorded as public domain by the author. The original surface work used cropped and colour-adjusted bill and wing details.
- 葉子 [iNaturalist 113093585](https://www.inaturalist.org/photos/113093585)　顔・嘴・胴の表面を合成。renshuchu [344216131](https://www.inaturalist.org/photos/344216131)　上胸の模様を加工・合成。[344216168](https://www.inaturalist.org/photos/344216168)　初期の胴幅の参考。制作時記録では[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。Recorded as CC0 at production. Face, bill, torso and breast details were composited. The last photo informed early body width.
- Tobias et al. (2022), [AVONET](https://doi.org/10.1111/ele.13898), [v7 dataset](https://doi.org/10.6084/m9.figshare.16586228.v7), file 34480856. 旧版の嘴断面の比率の資料。Inherited reference for bill proportions. [DataCite v7](https://api.datacite.org/dois/10.6084/m9.figshare.16586228.v7) lists [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). 4個体の嘴の長さに対する幅・厚みの比を参照。図表や計測値の原表は収録していません。Bill ratios for four adults informed the shape; source tables are not included.

## R46Aの観察資料　/　Additional observations

R46Aの観察では、羽の色の配置、明暗、翼下面の見え方を検討しました。新たな切り抜きや輪郭をモデルに貼り込んでいません。下記は手元の写真別台帳に記録された表示です。写真の条件は現在の表示を併記しています（2026年12月24日確認）。

The following photographs informed visual observations and summary measurements. No new crops or traced contours from these photographs have been embedded. Licence codes below follow the local photo ledger. Current notices checked on 24 December 2026; one difference is noted below.

- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)　Alexis Lours [163772227](https://www.inaturalist.org/photos/163772227)・[163772236](https://www.inaturalist.org/photos/163772236)　飛行中の羽列と翼の裏 / flight feathers and underwing.
- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)　Susanne Primdahl [427377991](https://www.inaturalist.org/photos/427377991)　展開した翼 / extended wing.
- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)　Frank Sengpiel [31267612](https://www.inaturalist.org/photos/31267612)、Stephan Mende [474153075](https://www.inaturalist.org/photos/474153075)、Afsar Nayakkan [404064316](https://www.inaturalist.org/photos/404064316)　背と肩 / back and shoulder.
- [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)　Aissa Djamel Filali [104443146](https://www.inaturalist.org/photos/104443146)、Peter Prins [55119400](https://www.inaturalist.org/photos/55119400)　背と肩 / back and shoulder.

- [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)　Lawrence Hylton [179357988](https://www.inaturalist.org/photos/179357988)　背・肩の明暗を観察。制作時の記録はBY、現在はBY-NC。写真の転載・画素の組み込みなし。Observation only; recorded as BY, now BY-NC. No image content reproduced.

## R47で照合した5点　/　Photographs studied for R47

各写真は [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。翼下面の2点、背側の3点で色の連続性を観察し、局所の色差を集計しました。後者のうち2点はR46Aでも参照しています。R47の追加部分は手続き的に造形・着色し、下記写真の画素、切り抜き、トレースをモデルに追加していません。

Recorded as CC BY-SA in the local ledger. Colour transitions were examined visually and sampled along short transects. The new plumage is procedural. No pixels or traced contours from these five photos were added to the model. 

- 胸から翼下面 / breast to underwing — Carles Pastor [5718018](https://www.inaturalist.org/photos/5718018) · Kudaibergen Amirekul [301526146](https://www.inaturalist.org/photos/301526146)
- 背から肩 / back to shoulder — Aissa Djamel Filali [104443146](https://www.inaturalist.org/photos/104443146) · Peter Prins [55119400](https://www.inaturalist.org/photos/55119400) · premchand [215950909](https://www.inaturalist.org/photos/215950909)


## 利用条件 / Licence

Seine A. Shintani & NIBB-CU Bio3D Hackathon Organizing Team. The four 3D models and accompanying original documentation are provided under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) to the extent of the licensors’ rights. Original sources retain their own terms. No endorsement is implied. See [LICENSE_MODEL.md](LICENSE_MODEL.md). 4モデルと独自解説に対して、権利を付与できる範囲で適用します。原資料・第三者の素材には各提供者の条件が適用されます。
