
export default {
  bootstrap: () => import('./main.server.mjs').then(m => m.default),
  inlineCriticalCss: false,
  baseHref: '/',
  locale: undefined,
  routes: [
  {
    "renderMode": 0,
    "route": "/"
  },
  {
    "renderMode": 0,
    "route": "/categories"
  },
  {
    "renderMode": 0,
    "route": "/products"
  },
  {
    "renderMode": 0,
    "route": "/products/compare"
  },
  {
    "renderMode": 0,
    "route": "/products/*"
  },
  {
    "renderMode": 0,
    "route": "/solutions"
  },
  {
    "renderMode": 0,
    "route": "/solutions/*"
  },
  {
    "renderMode": 0,
    "route": "/support"
  },
  {
    "renderMode": 0,
    "route": "/support/*"
  },
  {
    "renderMode": 0,
    "route": "/technologies"
  },
  {
    "renderMode": 0,
    "route": "/technologies/*"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-QJ7TC6KI.js"
    ],
    "route": "/pages/*"
  },
  {
    "renderMode": 0,
    "route": "/software"
  },
  {
    "renderMode": 1,
    "route": "/my-apps"
  },
  {
    "renderMode": 1,
    "route": "/cart"
  },
  {
    "renderMode": 1,
    "route": "/wishlist"
  },
  {
    "renderMode": 1,
    "route": "/checkout"
  },
  {
    "renderMode": 1,
    "route": "/shipping-address"
  },
  {
    "renderMode": 1,
    "route": "/shipping-address/*"
  },
  {
    "renderMode": 1,
    "route": "/login"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-H2WEWCFM.js"
    ],
    "route": "/qr-login"
  },
  {
    "renderMode": 1,
    "route": "/reset-password"
  },
  {
    "renderMode": 1,
    "route": "/register"
  },
  {
    "renderMode": 1,
    "route": "/profile"
  },
  {
    "renderMode": 1,
    "route": "/notifications"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-CC5SGO5E.js",
      "chunk-7XVGV2ZG.js"
    ],
    "route": "/chat"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-CC5SGO5E.js",
      "chunk-7XVGV2ZG.js"
    ],
    "route": "/chat/conversation/*"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-CC5SGO5E.js",
      "chunk-7XVGV2ZG.js"
    ],
    "route": "/chat/conversation/*/info"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-ESRYEMUX.js",
      "chunk-7XVGV2ZG.js"
    ],
    "route": "/chat/settings"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-ESRYEMUX.js",
      "chunk-7XVGV2ZG.js"
    ],
    "route": "/chat/settings/*"
  },
  {
    "renderMode": 1,
    "route": "/account"
  },
  {
    "renderMode": 1,
    "route": "/account/security"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-NGLXLCDG.js"
    ],
    "route": "/account/license"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-OBI3VLBY.js"
    ],
    "route": "/account/location"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-LAWFXOU7.js"
    ],
    "route": "/account/location/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-LAWFXOU7.js"
    ],
    "route": "/account/location/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-36DYZ52O.js"
    ],
    "route": "/account/department"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-QRHKB6B5.js"
    ],
    "route": "/account/department/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-QRHKB6B5.js"
    ],
    "route": "/account/department/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-D7R65CVF.js"
    ],
    "route": "/account/designation"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-E5ODWSVT.js"
    ],
    "route": "/account/designation/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-E5ODWSVT.js"
    ],
    "route": "/account/designation/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-QTHORKE6.js"
    ],
    "route": "/account/employee"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-SJBQD4NB.js"
    ],
    "route": "/account/employee/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-SJBQD4NB.js"
    ],
    "route": "/account/employee/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-E3E5I3EZ.js"
    ],
    "route": "/account/groups"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-A4YJ3CKJ.js"
    ],
    "route": "/account/groups/create"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-C3WANLCL.js"
    ],
    "route": "/account/groups/add-member"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-PZPCWT7K.js"
    ],
    "route": "/account/groups/assign-license"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-C3WANLCL.js"
    ],
    "route": "/account/groups/*/add-member"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-QQN5ZEM6.js",
      "chunk-GKOUG5VH.js"
    ],
    "route": "/account/user"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-5Y2ZNWAX.js",
      "chunk-GKOUG5VH.js"
    ],
    "route": "/account/user/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-5Y2ZNWAX.js",
      "chunk-GKOUG5VH.js"
    ],
    "route": "/account/user/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-S3IRSSMG.js"
    ],
    "route": "/account/address"
  },
  {
    "renderMode": 1,
    "route": "/my-orders"
  },
  {
    "renderMode": 0,
    "route": "/terms"
  },
  {
    "renderMode": 0,
    "route": "/contact"
  },
  {
    "renderMode": 0,
    "route": "/career"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-JHHJOB6N.js"
    ],
    "route": "/blog"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-6QRO4PVQ.js"
    ],
    "route": "/latest-news"
  },
  {
    "renderMode": 1,
    "route": "/orders/*"
  },
  {
    "renderMode": 1,
    "route": "/order-success"
  },
  {
    "renderMode": 1,
    "route": "/admin"
  },
  {
    "renderMode": 1,
    "redirectTo": "/admin/login",
    "route": "/admin/login"
  },
  {
    "renderMode": 1,
    "route": "/admin/users/new"
  },
  {
    "renderMode": 1,
    "route": "/admin/users/new/addresses"
  },
  {
    "renderMode": 1,
    "route": "/admin/users/*"
  },
  {
    "renderMode": 1,
    "route": "/admin/users/*/view"
  },
  {
    "renderMode": 1,
    "route": "/admin/users/*/addresses"
  },
  {
    "renderMode": 1,
    "route": "/admin/users/*/addresses/add"
  },
  {
    "renderMode": 1,
    "route": "/admin/users/*/addresses/*/edit"
  },
  {
    "renderMode": 1,
    "route": "/admin/products/new"
  },
  {
    "renderMode": 1,
    "route": "/admin/products/*"
  },
  {
    "renderMode": 1,
    "route": "/admin/product-categories/new"
  },
  {
    "renderMode": 1,
    "route": "/admin/product-categories/*"
  },
  {
    "renderMode": 1,
    "route": "/admin/product-subcategories/new"
  },
  {
    "renderMode": 1,
    "route": "/admin/product-subcategories/*"
  },
  {
    "renderMode": 1,
    "route": "/admin/home-ads/small-banner/*"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-HUTOHTVH.js"
    ],
    "route": "/admin/site-content"
  },
  {
    "renderMode": 1,
    "redirectTo": "/",
    "route": "/**"
  }
],
  entryPointToBrowserMapping: undefined,
  assets: {
    'index.csr.html': {size: 1694, hash: '21ff7cad0e66589b75a53fc53deaebcffd2701afdc0230b4021d234ba71b99ad', text: () => import('./assets-chunks/index_csr_html.mjs').then(m => m.default)},
    'index.server.html': {size: 2234, hash: '96988b721b68a46fd3f242f2650f1be49c246b36eaf7df20d93a3fe7def07689', text: () => import('./assets-chunks/index_server_html.mjs').then(m => m.default)}
  },
};
