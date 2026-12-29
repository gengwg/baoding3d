# Baoding in 3D · 三维保定

**[Open it · 打开看看](https://baoding.getmuyu.com)**

A 3D model of Baoding (保定), the old capital of Zhili in Hebei, China, that runs in the browser. Ride a bike, fly, take the train or follow a tour, in English or Chinese. Built with [Three.js](https://threejs.org), inspired by Roy Tan's [Singapore in 3D](https://sg3d.chazrt.com). Its siblings are [Paris](https://github.com/gengwg/paris3d), [Budapest](https://github.com/gengwg/budapest3d), [Oslo](https://github.com/gengwg/oslo3d), [Geneva](https://github.com/gengwg/geneva3d), [Warsaw](https://github.com/gengwg/warsaw3d), [Fremont](https://github.com/gengwg/fremont3d) and [Wangdu in 3D](https://github.com/gengwg/wangdu3d).

河北保定城区的浏览器三维漫游：骑车、飞行、坐火车或跟着导览看，可切换中英文。

## Run · 运行

No build step. Serve `site/` with any static server:

```bash
cd site && python3 -m http.server 8123
```

Merging to `main` deploys to GitHub Pages. For Cloudflare, run `npx wrangler deploy`.

Three.js and the fonts load from public CDNs, so it needs an internet connection.

## Files · 文件

| Path | What it is |
| :--- | :--- |
| `site/js/places.js`, `site/js/i18n.js` | Place notes and sources, English text |
| `site/js/city.js` | Ground, streets, railways, 91,000 buildings; detail streams in near the camera |
| `site/js/landmarks.js` | Hand-made landmarks |
| `site/js/life.js` | Trees, lamps, traffic, people, trains |
| `site/js/sky.js`, `site/js/tex.js`, `site/js/audio.js` | Sky and weather, painted textures, synthesised sound |
| `data/osm.json` | OpenStreetMap extract, with the Overpass query that made it |
| `data/buildings.tsv.gz` | Building outlines and heights, made by `tools/fetch-buildings.sh` |
| `tools/build-city.mjs` | Turns `data/` into `site/city.json`: `node tools/build-city.mjs` |

## What is real · 哪些是真的

Streets, railways, water and names come from OpenStreetMap, and building outlines from Overture Maps, all at their real positions. Storeys are estimated from a height dataset plus each building's shape and neighbours, so towers, walk-ups and low houses are mostly in the right places but single buildings can be wrong. Facades, roof colours, shop signs, people and traffic are illustrative. Landmarks are simplified from photographs and satellite images; the place cards say what is estimated.

街道、铁路、水系和地名来自 OpenStreetMap，房屋轮廓来自 Overture Maps，位置都是真的。层数是按高度数据、房屋形状和周边推算的，单栋可能不准。外观、招牌、行人车辆是示意。地标参照照片和卫星影像简化，卡片上有注明。

## Licence · 许可

Code: [MIT](LICENSE).

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). `data/osm.json` and `site/city.json` are available under the ODbL.
- Building outlines: [Overture Maps Foundation](https://docs.overturemaps.org/attribution/), mostly from [East Asian Buildings](https://doi.org/10.5281/zenodo.8174931) (Shi et al., CC BY 4.0).
- Building heights: [3D-GloBFP](https://doi.org/10.5281/zenodo.15459025) (Che et al., CC BY 4.0), matched to the outlines and rounded.
