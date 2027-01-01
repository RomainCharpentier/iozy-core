/**
 * Comics: the series and the albums of the legal deposit of France. The root holds the facades to
 * the core, {@code bnf} the source, {@code api} the albums of a series not owned yet.
 *
 * <p>A universe depends on the core, never the other way round, never on another universe - checked
 * by the modules test.
 */
@org.springframework.modulith.ApplicationModule(displayName = "BD")
package com.iozycore.comic;
