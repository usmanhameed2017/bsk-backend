import moment from "moment";
export const getTime = (time) => {
    return moment.utc(time).add(5, 'hours').format("DD-MMM, hh:mm:ss a");
};