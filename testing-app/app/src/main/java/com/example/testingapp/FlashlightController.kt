package com.example.testingapp

import android.content.Context
import android.hardware.camera2.CameraAccessException
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.os.Build
import android.util.Log

class FlashlightController(private val context: Context) {

    private val cameraManager: CameraManager? =
        context.getSystemService(Context.CAMERA_SERVICE) as? CameraManager
    private var cameraId: String? = null
    var isFlashlightOn: Boolean = false
        private set

    init {
        try {
            cameraManager?.cameraIdList?.forEach { id ->
                val characteristics = cameraManager.getCameraCharacteristics(id)
                val hasFlash = characteristics.get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
                val facing = characteristics.get(CameraCharacteristics.LENS_FACING)
                if (hasFlash && facing == CameraCharacteristics.LENS_FACING_BACK) {
                    cameraId = id
                    return@forEach
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Gagal menginisialisasi kamera untuk flashlight", e)
        }
    }

    fun setFlashlight(enabled: Boolean, callback: ((Boolean) -> Unit)? = null) {
        if (cameraId == null) {
            Log.e(TAG, "Camera ID dengan Flash tidak ditemukan pada perangkat ini.")
            callback?.invoke(false)
            return
        }

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                cameraManager?.setTorchMode(cameraId!!, enabled)
                isFlashlightOn = enabled
                Log.d(TAG, "Lampu senter berhasil diubah ke: $enabled")
                callback?.invoke(true)
            }
        } catch (e: CameraAccessException) {
            Log.e(TAG, "Akses kamera gagal saat mengubah senter: ${e.message}", e)
            callback?.invoke(false)
        } catch (e: Exception) {
            Log.e(TAG, "Error tidak terduga pada flashlight: ${e.message}", e)
            callback?.invoke(false)
        }
    }

    fun toggleFlashlight(callback: ((Boolean) -> Unit)? = null) {
        setFlashlight(!isFlashlightOn, callback)
    }

    companion object {
        private const val TAG = "FlashlightController"
    }
}
