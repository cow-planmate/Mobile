package com.planmate.planmate

import android.app.Application
import android.content.Context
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

  /** 설정에서 고른 글자 크기. "system"은 휴대폰 설정을 따른다. */
  @Volatile
  var textSize = TEXT_SIZE_SYSTEM
    private set

  private val largeTextResources: Resources by lazy { resourcesWithTextScale(MAX_TEXT_SCALE) }
  private val normalTextResources: Resources by lazy { resourcesWithTextScale(1f) }

  private fun resourcesWithTextScale(scale: Float): Resources =
      createConfigurationContext(Configuration().apply { fontScale = scale }).resources

  /** 휴대폰에서 고른 글자 배율. 앱이 따르는 범위(1~1.3) 안의 값이다. */
  fun phoneTextScale(): Float =
      super.getResources().configuration.fontScale.coerceIn(1f, MAX_TEXT_SCALE)

  fun saveTextSize(size: String) {
    textSize = size
    getSharedPreferences(TEXT_SIZE_PREFS, Context.MODE_PRIVATE)
        .edit()
        .putString(TEXT_SIZE_KEY, size)
        .apply()
  }

  // 앱 안의 다른 준비보다 먼저 읽어 두어야 첫 화면부터 고른 크기로 그린다.
  override fun attachBaseContext(base: Context) {
    super.attachBaseContext(base)
    textSize =
        getSharedPreferences(TEXT_SIZE_PREFS, Context.MODE_PRIVATE)
            .getString(TEXT_SIZE_KEY, null) ?: TEXT_SIZE_SYSTEM
  }

  /**
   * React Native는 maxFontSizeMultiplier를 글자 크기에만 쓰고 줄 높이에는 쓰지 않는다.
   * 휴대폰 글자를 1.3배보다 키우면 줄 높이만 더 커져 글자가 칸을 벗어나므로 배율 자체를 묶는다.
   * 설정에서 "보통"이나 "크게"를 골랐으면 휴대폰 설정 대신 그 배율을 쓴다.
   */
  override fun getResources(): Resources {
    val resources = super.getResources()
    val phoneScale = resources.configuration.fontScale
    return when {
      textSize == TEXT_SIZE_LARGE || (textSize == TEXT_SIZE_SYSTEM && phoneScale > MAX_TEXT_SCALE) ->
          largeTextResources
      textSize == TEXT_SIZE_NORMAL && phoneScale != 1f -> normalTextResources
      else -> resources
    }
  }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
  }

  private companion object {
    /** src/utils/textScale.ts의 MAX_TEXT_SCALE과 같은 값이다. */
    const val MAX_TEXT_SCALE = 1.3f

    /** src/utils/textSize.ts의 TextSize와 같은 값이다. */
    const val TEXT_SIZE_SYSTEM = "system"
    const val TEXT_SIZE_NORMAL = "normal"
    const val TEXT_SIZE_LARGE = "large"
    const val TEXT_SIZE_PREFS = "text_size"
    const val TEXT_SIZE_KEY = "size"
  }
}
