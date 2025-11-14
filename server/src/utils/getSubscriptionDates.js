const getSubscriptionDates = (monthCount = 1) => {
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + Number(monthCount));
    return { startDate, endDate };
};

module.exports = { getSubscriptionDates };