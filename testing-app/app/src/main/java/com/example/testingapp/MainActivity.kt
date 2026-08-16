package com.example.testingapp

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.view.View
import android.widget.ImageView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.google.android.material.button.MaterialButton
import com.google.android.material.card.MaterialCardView

class MainActivity : AppCompatActivity() {

    private lateinit var flashlightController: FlashlightController
    private lateinit var locationTracker: LocationTracker
    private var firebaseService: FirebaseService? = null

    // UI Elements
    private lateinit var viewConnectionDot: View
    private lateinit var tvConnectionStatus: TextView
    private lateinit var tvDeviceId: TextView
    private lateinit var cardFlashlight: MaterialCardView
    private lateinit var ivFlashlightIcon: ImageView
    private lateinit var tvFlashlightStatus: TextView
    private lateinit var tvPermLocationStatus: TextView
    private lateinit var tvPermCameraStatus: TextView
    private lateinit var tvPermMediaStatus: TextView
    private lateinit var btnGrantPermissions: MaterialButton

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { permissions ->
        updatePermissionsUI()
        firebaseService?.syncDeviceInfo()

        val locationGranted = permissions[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
                permissions[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        if (locationGranted) {
            locationTracker.startTracking()
        }

        Toast.makeText(this, "Izin akses diperbarui!", Toast.LENGTH_SHORT).show()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        initViews()
        initControllers()
        requestAppPermissions()
    }

    private fun initViews() {
        viewConnectionDot = findViewById(R.id.viewConnectionDot)
        tvConnectionStatus = findViewById(R.id.tvConnectionStatus)
        tvDeviceId = findViewById(R.id.tvDeviceId)
        cardFlashlight = findViewById(R.id.cardFlashlight)
        ivFlashlightIcon = findViewById(R.id.ivFlashlightIcon)
        tvFlashlightStatus = findViewById(R.id.tvFlashlightStatus)
        tvPermLocationStatus = findViewById(R.id.tvPermLocationStatus)
        tvPermCameraStatus = findViewById(R.id.tvPermCameraStatus)
        tvPermMediaStatus = findViewById(R.id.tvPermMediaStatus)
        btnGrantPermissions = findViewById(R.id.btnGrantPermissions)

        btnGrantPermissions.setOnClickListener {
            requestAppPermissions()
        }
    }

    private fun initControllers() {
        flashlightController = FlashlightController(this)

        locationTracker = LocationTracker(this) { location ->
            firebaseService?.updateLocation(location)
        }

        try {
            firebaseService = FirebaseService(
                context = this,
                flashlightController = flashlightController,
                onConnectionChanged = { isConnected ->
                    runOnUiThread {
                        viewConnectionDot.setBackgroundColor(
                            ContextCompat.getColor(
                                this,
                                if (isConnected) R.color.status_green else R.color.status_red
                            )
                        )
                        tvConnectionStatus.text = if (isConnected) {
                            getString(R.string.status_connected)
                        } else {
                            getString(R.string.status_connecting)
                        }
                    }
                },
                onFlashlightChanged = { isOn ->
                    runOnUiThread {
                        updateFlashlightUI(isOn)
                    }
                }
            )

            tvDeviceId.text = "Device ID: ${firebaseService?.deviceId}"
            firebaseService?.start()
        } catch (e: Exception) {
            tvConnectionStatus.text = "Firebase: Periksa google-services.json"
            tvDeviceId.text = "Device ID: ${DeviceInfoHelper.getDeviceId(this)}"
        }

        updatePermissionsUI()
    }

    private fun requestAppPermissions() {
        val permissionsToRequest = mutableListOf(
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION,
            Manifest.permission.CAMERA
        )

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            permissionsToRequest.add(Manifest.permission.READ_MEDIA_IMAGES)
            permissionsToRequest.add(Manifest.permission.READ_MEDIA_VIDEO)
        } else {
            permissionsToRequest.add(Manifest.permission.READ_EXTERNAL_STORAGE)
        }

        permissionLauncher.launch(permissionsToRequest.toTypedArray())
    }

    private fun updatePermissionsUI() {
        val permissions = DeviceInfoHelper.checkPermissions(this)

        // Location
        val locGranted = permissions["location"] == true
        tvPermLocationStatus.text = if (locGranted) "Aktif (Diizinkan)" else "Belum Diizinkan"
        tvPermLocationStatus.setTextColor(
            ContextCompat.getColor(this, if (locGranted) R.color.status_green else R.color.status_red)
        )

        // Camera / Flashlight
        val camGranted = permissions["camera"] == true
        tvPermCameraStatus.text = if (camGranted) "Aktif (Diizinkan)" else "Belum Diizinkan"
        tvPermCameraStatus.setTextColor(
            ContextCompat.getColor(this, if (camGranted) R.color.status_green else R.color.status_red)
        )

        // Media
        val mediaGranted = permissions["media"] == true
        tvPermMediaStatus.text = if (mediaGranted) "Aktif (Diizinkan)" else "Belum Diizinkan"
        tvPermMediaStatus.setTextColor(
            ContextCompat.getColor(this, if (mediaGranted) R.color.status_green else R.color.status_red)
        )
    }

    private fun updateFlashlightUI(isOn: Boolean) {
        tvFlashlightStatus.text = if (isOn) "HIDUP (ON)" else "MATI (OFF)"
        val color = ContextCompat.getColor(this, if (isOn) R.color.accent else R.color.white)
        tvFlashlightStatus.setTextColor(color)
        ivFlashlightIcon.setColorFilter(color)
    }

    override fun onResume() {
        super.onResume()
        updatePermissionsUI()
        firebaseService?.syncDeviceInfo()
        val permissions = DeviceInfoHelper.checkPermissions(this)
        if (permissions["location"] == true) {
            locationTracker.startTracking()
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        locationTracker.stopTracking()
    }
}
