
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
      "chunk-6NJKANW5.js"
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
      "chunk-DJAUVSZM.js"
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
      "chunk-KIM3HBEG.js",
      "chunk-DPLUBNMA.js"
    ],
    "route": "/chat"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-KIM3HBEG.js",
      "chunk-DPLUBNMA.js"
    ],
    "route": "/chat/conversation/*"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-KIM3HBEG.js",
      "chunk-DPLUBNMA.js"
    ],
    "route": "/chat/conversation/*/info"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-7L5THORG.js",
      "chunk-DPLUBNMA.js"
    ],
    "route": "/chat/settings"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-7L5THORG.js",
      "chunk-DPLUBNMA.js"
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
      "chunk-W2DNVYOA.js"
    ],
    "route": "/account/license"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-MWQPWOU6.js"
    ],
    "route": "/account/location"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-BMS6MZCW.js"
    ],
    "route": "/account/location/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-BMS6MZCW.js"
    ],
    "route": "/account/location/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-MNOEREU5.js"
    ],
    "route": "/account/department"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-FU2J3FEV.js"
    ],
    "route": "/account/department/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-FU2J3FEV.js"
    ],
    "route": "/account/department/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-LCJY4M4V.js"
    ],
    "route": "/account/designation"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-2MUXGUNJ.js"
    ],
    "route": "/account/designation/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-2MUXGUNJ.js"
    ],
    "route": "/account/designation/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-EBR4ZO2A.js"
    ],
    "route": "/account/employee"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-YC2DG6AS.js"
    ],
    "route": "/account/employee/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-YC2DG6AS.js"
    ],
    "route": "/account/employee/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-E3Z4PYAS.js"
    ],
    "route": "/account/groups"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-4Y6OLZJL.js"
    ],
    "route": "/account/groups/create"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-FDUU4B5F.js"
    ],
    "route": "/account/groups/add-member"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-FVVHU5IY.js"
    ],
    "route": "/account/groups/assign-license"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-FDUU4B5F.js"
    ],
    "route": "/account/groups/*/add-member"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-IZTCHQCB.js",
      "chunk-EPLPIYJE.js"
    ],
    "route": "/account/user"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-LZQSLWLV.js",
      "chunk-EPLPIYJE.js"
    ],
    "route": "/account/user/add"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-LZQSLWLV.js",
      "chunk-EPLPIYJE.js"
    ],
    "route": "/account/user/*/edit"
  },
  {
    "renderMode": 1,
    "preload": [
      "chunk-DCXY4BB3.js"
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
      "chunk-3OIQGTEC.js"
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
      "chunk-HH6JLTYM.js"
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
    'index.csr.html': {size: 1694, hash: '99fcddf3e078b2170dad9f6f48900e775ae168b8a8802e6314911ceafed9b765', text: () => import('./assets-chunks/index_csr_html.mjs').then(m => m.default)},
    'index.server.html': {size: 2234, hash: 'ee2ed49a57458fb0a9469e754aeea3915286673e44514700b31d9626b0fa8df0', text: () => import('./assets-chunks/index_server_html.mjs').then(m => m.default)}
  },
};
