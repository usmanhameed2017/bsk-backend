// Pagination
const pagination = (request, response, next) => {
    const page = parseInt(request.query?.page) || 1;
    const limit = parseInt(request.query?.limit) || 10;
    const search = request.query?.search?.trim() || "";

    // Safe limit cap
    const safeLimit = Math.min(limit, 100);

    // Inject properties into request object
    request.paginate = { page, limit:safeLimit, search };
    return next();
};

module.exports = { pagination };