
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
      "chunk-CC53BHZI.js"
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
      "chunk-24MR2NPU.js"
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
      "chunk-LQ6RKVO2.js",
      "chunk-XLYIYWX6.js"
    ],
    "route": "/chat"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-LQ6RKVO2.js",
      "chunk-XLYIYWX6.js"
    ],
    "route": "/chat/conversation/*"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-LQ6RKVO2.js",
      "chunk-XLYIYWX6.js"
    ],
    "route": "/chat/conversation/*/info"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-WCXRT3ER.js",
      "chunk-XLYIYWX6.js"
    ],
    "route": "/chat/settings"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-WCXRT3ER.js",
      "chunk-XLYIYWX6.js"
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
      "chunk-MWB2WWWM.js"
    ],
    "route": "/account/license"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-5YGT6GIV.js"
    ],
    "route": "/account/location"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-OVQAFFTN.js"
    ],
    "route": "/account/location/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-OVQAFFTN.js"
    ],
    "route": "/account/location/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-PNILBH3H.js"
    ],
    "route": "/account/department"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-RCXV27LP.js"
    ],
    "route": "/account/department/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-RCXV27LP.js"
    ],
    "route": "/account/department/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-F7NPKKGZ.js"
    ],
    "route": "/account/designation"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-UUP3WGMR.js"
    ],
    "route": "/account/designation/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-UUP3WGMR.js"
    ],
    "route": "/account/designation/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-KMCT66RW.js"
    ],
    "route": "/account/employee"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-7KA4Y2GX.js"
    ],
    "route": "/account/employee/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-7KA4Y2GX.js"
    ],
    "route": "/account/employee/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-CBGLQWLS.js"
    ],
    "route": "/account/groups"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-3IBE6J7H.js"
    ],
    "route": "/account/groups/create"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-QNEARDIJ.js"
    ],
    "route": "/account/groups/add-member"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-NC5NZLRH.js"
    ],
    "route": "/account/groups/assign-license"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-QNEARDIJ.js"
    ],
    "route": "/account/groups/*/add-member"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-IF6FJS4C.js",
      "chunk-DRVNQNE6.js"
    ],
    "route": "/account/user"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-PQHS7PCL.js",
      "chunk-DRVNQNE6.js"
    ],
    "route": "/account/user/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-PQHS7PCL.js",
      "chunk-DRVNQNE6.js"
    ],
    "route": "/account/user/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-23K6JLKF.js"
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
      "chunk-Y2URJLMD.js"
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
      "chunk-A45Z7SFY.js"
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
    'index.csr.html': {size: 1694, hash: '9635257887f0f4027277e0d468a72107e36132cb8096496f28c2f35d35a24a55', text: () => import('./assets-chunks/index_csr_html.mjs').then(m => m.default)},
    'index.server.html': {size: 2234, hash: '5f91d4802aa46cb43680ede8212817b10799f166b12a58ebe3eb08a67aa0eb19', text: () => import('./assets-chunks/index_server_html.mjs').then(m => m.default)}
  },
};
