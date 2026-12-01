import * as resourceService from '../services/resource.service.js';
import { success } from '../utils/apiResponse.js';

export async function list(req, res) {
  const result = await resourceService.listResource(req.params.resource, req.user, req.query);
  return success(res, result.data, 'Dữ liệu', 200, result.meta);
}

export async function create(req, res) {
  const data = req.params.resource === 'students'
    ? await resourceService.createStudentIntake(req.body)
    : await resourceService.createResource(req.params.resource, req.body);
  return success(res, data, 'Đã tạo dữ liệu', 201);
}

export async function createStudentAccount(req, res) {
  const data = await resourceService.createStudentAccount(req.params.id, req.body);
  return success(res, data, 'Đã tạo tài khoản học viên', 201);
}

export async function update(req, res) {
  const data = await resourceService.updateResource(req.params.resource, req.params.id, req.body);
  return success(res, data, 'Đã cập nhật');
}

export async function updateRole(req, res) {
  const data = await resourceService.updateUserRole(req.params.id, req.body.role);
  return success(res, data, 'Đã cập nhật vai trò');
}

export async function updateStatus(req, res) {
  const data = await resourceService.updateUserStatus(req.params.id, req.body.status);
  return success(res, data, 'Đã cập nhật trạng thái');
}
