# 感應垃圾桶：伺服馬達黏哪裡？舵臂怎麼接蓋子？

網頁：https://norason666.github.io/servo-lid-mount/

照西湖國小樣品繪製的 three.js 3D 教材（可旋轉），配合「03 感應垃圾桶」Qblock 程式
（馬達接 D5、0 度＝關、90 度＝開、分段 9×10 度）。

- `world.js`：3D 模型（紙盒、SG90 依實際尺寸、超音波、Quno、行動電源）
- `steps.js`：各步驟的旁白、條列、鏡頭與動作（網頁與影片共用）
- `index.html`：互動網頁；`video.html`＋`build_video.py`：逐格截圖＋macOS 美佳旁白＋ffmpeg 產生 `video.mp4`
- 本機預覽需 http 伺服器（ES module）：`python3 -m http.server 8765`
