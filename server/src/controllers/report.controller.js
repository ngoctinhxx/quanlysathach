import * as reportService from '../services/report.service.js';
import { success } from '../utils/apiResponse.js';

export async function overview(req, res) {
  return success(res, await reportService.getOverview());
}
export async function report(req, res) {
  return success(res, await reportService.getReport(req.params.resource));
}
