package com.planmate.planmate

import android.app.Application
import android.content.res.Configuration
import android.content.res.Resources
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.ReactNativeHost
import com.facebook.react.ReactPackage
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.defaults.DefaultReactNativeHost

class MainApplication : Application(), ReactApplication {

  override val reactNativeHost: ReactNativeHost =
      object : DefaultReactNativeHost(this) {
        override fun getPackages(): List<ReactPackage> =
            PackageList(this).packages.apply {
              add(SoftInputModePackage())
              add(GoogleSignInPackage())
            }

        override fun getJSMainModuleName(): String = "index"

        override fun getUseDeveloperSupport(): Boolean = BuildConfig.DEBUG

        override val isNewArchEnabled: Boolean = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
        override val isHermesEnabled: Boolean = BuildConfig.IS_HERMES_ENABLED
      }

  override val reactHost: ReactHost
    get() = getDefaultReactHost(applicationContext, reactNativeHost)

  private val cappedTextResources: Resources by lazy {
    createConfigurationContext(Configuration().apply { fontScale = MAX_TEXT_SCALE }).resources
  }

  /**
   * React Native는 maxFontSizeMultiplier를 글자 크기에만 쓰고 줄 높이에는 쓰지 않는다.
   * 휴대폰 글자를 1.3배보다 키우면 줄 높이만 더 커져 글자가 칸을 벗어나므로 배율 자체를 묶는다.
   */
  override fun getResources(): Resources {
    val resources = super.getResources()
    return if (resources.configuration.fontScale > MAX_TEXT_SCALE) cappedTextResources
    else resources
  }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
  }

  private companion object {
    /** src/utils/textScale.ts의 MAX_TEXT_SCALE과 같은 값이다. */
    const val MAX_TEXT_SCALE = 1.3f
  }
}
