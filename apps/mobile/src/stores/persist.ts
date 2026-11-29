import AsyncStorage from "@react-native-async-storage/async-storage";
import { createJSONStorage } from "zustand/middleware";

/** zustand persist → AsyncStorage (вэб дээр localStorage-д буулгана) */
export const asyncJSONStorage = createJSONStorage(() => AsyncStorage);
