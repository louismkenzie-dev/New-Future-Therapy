Pod::Spec.new do |s|
  s.name           = 'ReflectionsModel'
  s.version        = '1.0.0'
  s.summary        = "NewFuture Reflections on Apple's on-device foundation model"
  s.description    = "Calls Apple's Foundation Models framework so reflections are generated on the iPhone itself."
  s.license        = 'UNLICENSED'
  s.author         = 'New Future Therapy'
  s.homepage       = 'https://www.newfuturetherapy.co.uk'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # The app still installs on iPhones older than iOS 26, so the framework is
  # weak-linked and every use of it is behind an availability check.
  s.weak_frameworks = 'FoundationModels'

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
