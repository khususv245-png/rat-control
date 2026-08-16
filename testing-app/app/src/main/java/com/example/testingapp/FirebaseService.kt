package com.example.testingapp

import android.content.Context
import android.location.Location
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import com.google.firebase.database.DataSnapshot
import com.google.firebase.database.DatabaseError
import com.google.firebase.database.DatabaseReference
import com.google.firebase.database.FirebaseDatabase
import com.google.firebase.database.ServerValue
import com.google.firebase.database.ValueEventListener

class FirebaseService(
    private val context: Context,
    private val flashlightController: FlashlightController,
    private val onConnectionChanged: (Boolean) -> Unit,
    private val onFlashlightChanged: (Boolean) -> Unit
) {

    private val database: FirebaseDatabase = FirebaseDatabase.getInstance()
    val deviceId: String = DeviceInfoHelper.getDeviceId(context)
    private val deviceRef: DatabaseReference = database.getReference("devices").child(deviceId)
    private val commandsRef: DatabaseReference = deviceRef.child("commands")
    private val infoRef: DatabaseReference = deviceRef.child("info")

    fun start() {
        monitorConnection()
        syncDeviceInfo()
        listenForCommands()
    }

    private fun monitorConnection() {
        val connectedRef = database.getReference(".info/connected")
        connectedRef.addValueEventListener(object : ValueEventListener {
            override fun onDataChange(snapshot: DataSnapshot) {
                val connected = snapshot.getValue(Boolean::class.java) ?: false
                if (connected) {
                    // Set online status & configure onDisconnect trigger
                    infoRef.child("online").setValue(true)
                    infoRef.child("lastSeen").setValue(ServerValue.TIMESTAMP)

                    infoRef.child("online").onDisconnect().setValue(false)
                    infoRef.child("lastSeen").onDisconnect().setValue(ServerValue.TIMESTAMP)
                    
                    onConnectionChanged(true)
                    Log.d(TAG, "Terhubung ke Firebase Realtime Database.")
                } else {
                    onConnectionChanged(false)
                    Log.d(TAG, "Terputus dari Firebase.")
                }
            }

            override fun onCancelled(error: DatabaseError) {
                Log.e(TAG, "Error monitoring connection: ${error.message}")
            }
        })
    }

    fun syncDeviceInfo() {
        val (batteryLevel, isCharging) = DeviceInfoHelper.getBatteryInfo(context)
        val permissions = DeviceInfoHelper.checkPermissions(context)

        val infoMap = mapOf(
            "deviceId" to deviceId,
            "deviceName" to DeviceInfoHelper.getDeviceName(),
            "model" to Build.MODEL,
            "manufacturer" to Build.MANUFACTURER,
            "osVersion" to "Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})",
            "batteryLevel" to batteryLevel,
            "isCharging" to isCharging,
            "ipAddress" to DeviceInfoHelper.getIpAddress(),
            "online" to true,
            "lastSeen" to ServerValue.TIMESTAMP
        )

        infoRef.updateChildren(infoMap)
        deviceRef.child("permissions").setValue(permissions)
        Log.d(TAG, "Informasi perangkat dan perizinan disinkronkan ke Firebase.")
    }

    fun updateLocation(location: Location) {
        val locMap = mapOf(
            "latitude" to location.latitude,
            "longitude" to location.longitude,
            "accuracy" to location.accuracy,
            "speed" to location.speed,
            "altitude" to location.altitude,
            "timestamp" to System.currentTimeMillis()
        )
        deviceRef.child("location").setValue(locMap)
    }

    private fun listenForCommands() {
        // 1. Flashlight Remote Command Listener
        commandsRef.child("flashlight").addValueEventListener(object : ValueEventListener {
            override fun onDataChange(snapshot: DataSnapshot) {
                val shouldTurnOn = snapshot.getValue(Boolean::class.java) ?: false
                Log.d(TAG, "Menerima perintah Flashlight dari Admin: $shouldTurnOn")
                
                flashlightController.setFlashlight(shouldTurnOn) { success ->
                    if (success) {
                        onFlashlightChanged(shouldTurnOn)
                    }
                }
            }

            override fun onCancelled(error: DatabaseError) {
                Log.e(TAG, "Error listening for flashlight command: ${error.message}")
            }
        })

        // 2. Vibrate Remote Command Listener
        commandsRef.child("vibrate").addValueEventListener(object : ValueEventListener {
            override fun onDataChange(snapshot: DataSnapshot) {
                val triggerVibrate = snapshot.getValue(Boolean::class.java) ?: false
                if (triggerVibrate) {
                    triggerDeviceVibrate()
                }
            }

            override fun onCancelled(error: DatabaseError) {}
        })
    }

    private fun triggerDeviceVibrate() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vibratorManager = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                vibratorManager?.defaultVibrator?.vibrate(
                    VibrationEffect.createOneShot(500, VibrationEffect.DEFAULT_AMPLITUDE)
                )
            } else {
                @Suppress("DEPRECATION")
                val vibrator = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
                vibrator?.vibrate(500)
            }
            Log.d(TAG, "Getar dieksekusi dari perintah remote.")
        } catch (e: Exception) {
            Log.e(TAG, "Gagal menggetarkan perangkat: ${e.message}")
        }
    }

    companion object {
        private const val TAG = "FirebaseService"
    }
}
