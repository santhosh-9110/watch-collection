const SHIPPING_OPTIONS = {
  standard: {
    id: "standard",
    label: "Standard Delivery",
    fee: 149,
    eta: "3-5 business days",
  },
  express: {
    id: "express",
    label: "Express Priority",
    fee: 299,
    eta: "1-2 business days",
  },
};

const FREE_STANDARD_SHIPPING_THRESHOLD = 25000;

function getShippingOption(shippingMethod, subtotal) {
  const selected =
    SHIPPING_OPTIONS[shippingMethod] || SHIPPING_OPTIONS.standard;

  const fee =
    selected.id === "standard" && subtotal >= FREE_STANDARD_SHIPPING_THRESHOLD
      ? 0
      : selected.fee;

  return {
    ...selected,
    fee,
  };
}

function calculateOrderSummary(catalogMap, cartItems, shippingMethod) {
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    const error = new Error("Your cart is empty.");
    error.statusCode = 400;
    throw error;
  }

  const items = cartItems.map((item) => {
    const watchId = Number(item.watchId);
    const quantity = Number(item.quantity);
    const watch = catalogMap.get(watchId);

    if (!watch) {
      const error = new Error("One of the selected watches was not found.");
      error.statusCode = 400;
      throw error;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      const error = new Error("Please choose a valid quantity.");
      error.statusCode = 400;
      throw error;
    }

    const unitPrice = Number(watch.price);
    const lineTotal = unitPrice * quantity;

    return {
      watchId,
      title: watch.title,
      quantity,
      unitPrice,
      lineTotal,
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const shipping = getShippingOption(shippingMethod, subtotal);

  return {
    items,
    subtotal,
    shippingMethod: shipping.id,
    shippingLabel: shipping.label,
    shippingEta: shipping.eta,
    shippingFee: shipping.fee,
    total: subtotal + shipping.fee,
  };
}

module.exports = {
  SHIPPING_OPTIONS,
  FREE_STANDARD_SHIPPING_THRESHOLD,
  getShippingOption,
  calculateOrderSummary,
};
