/**
 * Deep-merged into the Admin dashboard's i18next resources at build time
 * (Medusa's admin Vite plugin auto-discovers this file). Used here to patch
 * Medusa's own official Romanian translation for "orders.fulfillment.number",
 * which ships (in @medusajs/dashboard's ro.json) as the broken
 * "# de îndeplinire{{number}}" instead of "Îndeplinire #{{number}}".
 */
export default {
  ro: {
    translation: {
      orders: {
        fulfillment: {
          number: "Îndeplinire #{{number}}",
        },
      },
    },
  },
};
