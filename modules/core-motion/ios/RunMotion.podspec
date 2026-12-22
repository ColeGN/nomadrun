# Named RunMotion because a pod called CoreMotion would clash with Apple's framework.
Pod::Spec.new do |s|
  s.name           = 'RunMotion'
  s.version        = '1.0.0'
  s.summary        = 'CMPedometer steps, distance and cadence for NomadRun'
  s.license        = 'UNLICENSED'
  s.author         = 'NomadRun'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'CoreMotion'
  s.source_files   = '**/*.swift'
end
