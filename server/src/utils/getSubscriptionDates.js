const getSubscriptionDates = (plan) => {
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + (plan === "Yearly" ? 12 : 1));
    return { startDate, endDate };
};

module.exports = { getSubscriptionDates };