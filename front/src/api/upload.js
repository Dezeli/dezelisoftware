// front/src/api/upload.js
import axiosInstance from './axios'

// 이미지를 올리고 { path, url } 을 돌려준다
export async function uploadImage(file) {
    const formData = new FormData()
    formData.append('file', file)
    const response = await axiosInstance.post('/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
    })
    return response.data
}
