// Occupy the Harness presentation slots using the application's existing Prista mark.
// Keep the upstream module id because the runtime's boot graph addresses that id.
window.__ModuleLoader__.load({
  id: "@deepseek-ai/dsh-client-ui-brand-official",
  factory: (require) => {
    const { jsx } = require("react/jsx-runtime");
    function PristaMark({ size = 34, className }) {
      return jsx("img", {
        src: "./favicon.svg",
        alt: "PristaTech logo",
        width: size,
        height: size,
        className,
        style: { objectFit: "contain", flexShrink: 0 }
      });
    }
    function PristaName() {
      return jsx("span", {
        children: "PristaTech Harness",
        style: { fontSize: 14, fontWeight: 600, whiteSpace: "normal", lineHeight: 1.2 }
      });
    }
    function apply(ctx) {
      ctx.slots.inject("sidebar.brand.mark", () => ctx.slots.inject("sidebar.brand.name", function* () {
        yield ctx.slots.register({ name: "sidebar.brand.mark" }, PristaMark);
        yield ctx.slots.register({ name: "sidebar.brand.name" }, PristaName);
      }));
      ctx.slots.inject("conversation.hero.brand.mark", function* () {
        yield ctx.slots.register({ name: "conversation.hero.brand.mark" }, PristaMark);
      });
    }
    return { inject: ["slots"], apply };
  }
});
