/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-5ccb27be'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "terms-conditions.html",
    "revision": "558ff5af429923b4930a59f8d9222c0a"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "23dd647af8801b0984774e4c50640833"
  }, {
    "url": "pwa-512x512.png",
    "revision": "a5ab592233e6ee148ac190f9a0dc3d37"
  }, {
    "url": "pwa-192x192.png",
    "revision": "c623786167d8dd945378446452c6bc57"
  }, {
    "url": "privacy-policy.html",
    "revision": "0c1b0f6eb5ba0f51300c72d1b6606342"
  }, {
    "url": "manifest.webmanifest",
    "revision": "aeb4c3e680d7b978e7ec4bbefa67558a"
  }, {
    "url": "index.html",
    "revision": "f5e2ff4d5acb6d2eabfb87de89151eb3"
  }, {
    "url": "icon.svg",
    "revision": "91ea16c6ddd88f1dc6d65b8f32eff64a"
  }, {
    "url": "favicon.ico",
    "revision": "e9ff0e1fac990387c2202ad110a3ea82"
  }, {
    "url": "data-deletion.html",
    "revision": "3c6a870d54dc7754f4187cf2400ab4da"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "f915461c6be5a52c3456a936472d4e4a"
  }, {
    "url": "src/assets/images/swami_vivekananda_avatar_1796831353827.jpg",
    "revision": "549379856ffa9a6e2f66427f5327120a"
  }, {
    "url": "src/assets/images/saleem_physics_avatar_1797597302814.jpg",
    "revision": "4fd579afc97607ac8df83b17529183c7"
  }, {
    "url": "src/assets/images/sachin_maths_avatar_1797597303421.jpg",
    "revision": "9b1c2fb60c06a2e188c11f3e7e5bd3b8"
  }, {
    "url": "src/assets/images/rohit_organic_avatar_1797597302612.jpg",
    "revision": "f1800f2872ac6bc2eddbdf5a2c3f1046"
  }, {
    "url": "src/assets/images/rahul_physical_avatar_1797597301906.jpg",
    "revision": "4b96b908274a9d1f9d49d2bf03e7064c"
  }, {
    "url": "src/assets/images/amitabh_inorganic_avatar_1797597304013.jpg",
    "revision": "93ee9a9387fb0f7dc0783bdcac34cedb"
  }, {
    "url": "assets/web-DyTzclVb.js",
    "revision": null
  }, {
    "url": "assets/swami_vivekananda_avatar_1796831353827-BDaoVOmu.jpg",
    "revision": null
  }, {
    "url": "assets/storeBooks-BHBBU2Io.js",
    "revision": null
  }, {
    "url": "assets/saleem_physics_avatar_1797597302814-DGfvMrHq.jpg",
    "revision": null
  }, {
    "url": "assets/sachin_maths_avatar_1797597303421-BNmHF2kF.jpg",
    "revision": null
  }, {
    "url": "assets/rolldown-runtime-BLXQ4ufn.js",
    "revision": null
  }, {
    "url": "assets/rohit_organic_avatar_1797597302612-BC7dwqOg.jpg",
    "revision": null
  }, {
    "url": "assets/react-vendor-B07lN_bd.js",
    "revision": null
  }, {
    "url": "assets/rahul_physical_avatar_1797597301906-DESzRdZT.jpg",
    "revision": null
  }, {
    "url": "assets/pyqChapterQuestions-C55AWhNG.js",
    "revision": null
  }, {
    "url": "assets/preload-helper-DdBB-4Xk.js",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-800-normal-RJeUj2Vn.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-700-normal-cFkvzEPX.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-600-normal-De5baFTn.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-500-normal-DrRwA2q0.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-400-normal-DltAH6JV.woff2",
    "revision": null
  }, {
    "url": "assets/pdfjs-vendor-B3UQGf1V.js",
    "revision": null
  }, {
    "url": "assets/pdfStorage-Bp4zGMnO.js",
    "revision": null
  }, {
    "url": "assets/pdf.worker.min-CIqJB0yW.mjs",
    "revision": null
  }, {
    "url": "assets/noto-sans-devanagari-devanagari-700-normal-D19n4Y7O.woff2",
    "revision": null
  }, {
    "url": "assets/noto-sans-devanagari-devanagari-600-normal-BwJuRDY1.woff2",
    "revision": null
  }, {
    "url": "assets/noto-sans-devanagari-devanagari-400-normal-C3q9GkHA.woff2",
    "revision": null
  }, {
    "url": "assets/index-trQx9snk.css",
    "revision": null
  }, {
    "url": "assets/index-CveIDik8.js",
    "revision": null
  }, {
    "url": "assets/icons-vendor-dCr2CR1i.js",
    "revision": null
  }, {
    "url": "assets/dist-l72PKGDX.js",
    "revision": null
  }, {
    "url": "assets/curriculum-COpflBOM.js",
    "revision": null
  }, {
    "url": "assets/books-enricher-B8NL2EHv.js",
    "revision": null
  }, {
    "url": "assets/books-catalog-c-DyTdBAC-.js",
    "revision": null
  }, {
    "url": "assets/books-catalog-b-D131p9ax.js",
    "revision": null
  }, {
    "url": "assets/books-catalog-a-CXPk_2V6.js",
    "revision": null
  }, {
    "url": "assets/bookAudioEngine-Dv0x1Qc7.js",
    "revision": null
  }, {
    "url": "assets/apiBase-CCwDVR7P.js",
    "revision": null
  }, {
    "url": "assets/amitabh_inorganic_avatar_1797597304013-DI0K4mWQ.jpg",
    "revision": null
  }, {
    "url": "assets/UtilityViews-B0EHTRzx.js",
    "revision": null
  }, {
    "url": "assets/TextbookReaderView-B5G9B4Ox.js",
    "revision": null
  }, {
    "url": "assets/TestView-C-A23qwq.js",
    "revision": null
  }, {
    "url": "assets/SubjectTeacherDriveModal-We2tGcpb.js",
    "revision": null
  }, {
    "url": "assets/SubjectSideDrawer-CTE7CRM3.js",
    "revision": null
  }, {
    "url": "assets/StudyResourceView-BvRnv_hC.js",
    "revision": null
  }, {
    "url": "assets/StoreView-C7wY6IFo.js",
    "revision": null
  }, {
    "url": "assets/SmartNativeAdBar-BBppSZhl.js",
    "revision": null
  }, {
    "url": "assets/SideMenuViews-Dx-ZPHIW.js",
    "revision": null
  }, {
    "url": "assets/SectionAdminModal-BlNY1blj.js",
    "revision": null
  }, {
    "url": "assets/ReadLearnView-QDtyJvEO.js",
    "revision": null
  }, {
    "url": "assets/QuickMenuDrawer-C_OM8q6F.js",
    "revision": null
  }, {
    "url": "assets/PyqChapterView-BDPiGIwy.js",
    "revision": null
  }, {
    "url": "assets/PostDoubleClickVideos-CbI5q7fv.js",
    "revision": null
  }, {
    "url": "assets/PdfCanvasViewer-PBuHbSoO.js",
    "revision": null
  }, {
    "url": "assets/PWAInstallButton-CEkpdp5P.js",
    "revision": null
  }, {
    "url": "assets/NotificationsView-CrN96U6s.js",
    "revision": null
  }, {
    "url": "assets/NotesView-b_78wEH2.js",
    "revision": null
  }, {
    "url": "assets/MentorVideoView-GdP9F5Cl.js",
    "revision": null
  }, {
    "url": "assets/MentorTrackPages-DdlyqDfb.js",
    "revision": null
  }, {
    "url": "assets/MentorPostView-DyYQI-Ts.js",
    "revision": null
  }, {
    "url": "assets/MentorAttendanceView-mGXdSuSc.js",
    "revision": null
  }, {
    "url": "assets/MentorAnimationView-CI-cbH3d.js",
    "revision": null
  }, {
    "url": "assets/InAppDriveExplorer-CvmKtH7Z.js",
    "revision": null
  }, {
    "url": "assets/FocusModeView-Dl6bgXOV.js",
    "revision": null
  }, {
    "url": "assets/FloatingSectionAdminButton-YrPcA1TF.js",
    "revision": null
  }, {
    "url": "assets/CoinAverageGameView-FnRJw-Vj.js",
    "revision": null
  }, {
    "url": "assets/ChapterDrillView-Dxi2pLr-.js",
    "revision": null
  }, {
    "url": "assets/AskRevisionModal-lDsU4Hq3.js",
    "revision": null
  }, {
    "url": "assets/AdMobInterstitialModal-CDLbS2ok.js",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-27-11-18-43-28_40deb401b9ffe8e1df2f1cc5ba480b12_e25e6a4e.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-27-11-18-34-86_40deb401b9ffe8e1df2f1cc5ba480b12_4b4f0944.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-27-11-18-27-80_40deb401b9ffe8e1df2f1cc5ba480b12_3d8855b9.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-27-11-16-29-18_40deb401b9ffe8e1df2f1cc5ba480b12_9a127396.jpg",
    "revision": null
  }, {
    "url": "/src/assets/images/swami_vivekananda_avatar_1796831353827.jpg",
    "revision": "1"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "f915461c6be5a52c3456a936472d4e4a"
  }, {
    "url": "data-deletion.html",
    "revision": "3c6a870d54dc7754f4187cf2400ab4da"
  }, {
    "url": "favicon.ico",
    "revision": "e9ff0e1fac990387c2202ad110a3ea82"
  }, {
    "url": "icon.svg",
    "revision": "91ea16c6ddd88f1dc6d65b8f32eff64a"
  }, {
    "url": "privacy-policy.html",
    "revision": "0c1b0f6eb5ba0f51300c72d1b6606342"
  }, {
    "url": "pwa-192x192.png",
    "revision": "c623786167d8dd945378446452c6bc57"
  }, {
    "url": "pwa-512x512.png",
    "revision": "a5ab592233e6ee148ac190f9a0dc3d37"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "23dd647af8801b0984774e4c50640833"
  }, {
    "url": "robots.txt",
    "revision": "046b60e481b9bcc471a681857cb8ca5a"
  }, {
    "url": "terms-conditions.html",
    "revision": "558ff5af429923b4930a59f8d9222c0a"
  }, {
    "url": "manifest.webmanifest",
    "revision": "aeb4c3e680d7b978e7ec4bbefa67558a"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("/index.html"), {
    denylist: [/^\/api\//, /^\/privacy-policy\.html$/, /^\/terms-conditions\.html$/, /^\/data-deletion\.html$/, /^\/\.well-known\//]
  }));
  workbox.registerRoute(/\/api\/drive-folder\/.*/i, new workbox.StaleWhileRevalidate({
    "cacheName": "bhartea-drive-folders-v1",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 80,
      maxAgeSeconds: 604800
    }), new workbox.CacheableResponsePlugin({
      statuses: [200]
    })]
  }), 'GET');
  workbox.registerRoute(/\/api\/drive-file\/.*/i, new workbox.CacheFirst({
    "cacheName": "bhartea-drive-files-v1",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 200,
      maxAgeSeconds: 2592000
    }), new workbox.CacheableResponsePlugin({
      statuses: [200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/i\.ytimg\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "bhartea-yt-thumbs-v1",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 120,
      maxAgeSeconds: 2592000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/\/src\/assets\/.*/i, new workbox.CacheFirst({
    "cacheName": "bhartea-unbundled-assets-v1",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 60,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
