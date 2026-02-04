// src/components/TrayPackaging.jsx
import React, { useRef, useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import c4i4logo from "../assets/images/c4i4-Logo-02.png";
import headerc4i4logo from "../assets/images/C4i4Logo.png";
import {
  setCapturedImage,
  setProcessedImage,
  setPredictionCount,
  setStatus,
  resetState,
} from "../features/imageSlice";
import { uploadImage, getPackagingImageUrl } from "../services/api";
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Stack,
  Paper,
  IconButton,
  Link,
  Backdrop,
  CircularProgress,
  ToggleButton,
  ToggleButtonGroup,
  useTheme,
  alpha,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import {
  Camera,
  Upload,
  Play,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Package,
  PackageCheck,
  PackageX,
  Sun,
  Moon,
  RotateCw,
} from "lucide-react";

const TrayPackaging = ({ toggleTheme, mode }) => {
  const videoRef = useRef(null);
  const dispatch = useDispatch();
  const theme = useTheme();
  const [loading, setLoading] = useState(false);
  const [stream, setStream] = useState(null);
  const [blinkImage, setBlinkImage] = useState(null);
  const [trayType, setTrayType] = useState("blue");

  const module = "packaging";
  const {
    capturedImage,
    processedImage,
    processedImageNoblink,
    detectedCount,
    missingCount,
    misorientedCount,
    status,
    shouldBlink,
  } = useSelector((state) => state.image[module]);

  // Blinking logic
  useEffect(() => {
    let interval;
    if (shouldBlink && processedImage && processedImageNoblink) {
      let toggle = true;
      interval = setInterval(() => {
        setBlinkImage(toggle ? processedImageNoblink : processedImage);
        toggle = !toggle;
      }, 1000);
    } else {
      setBlinkImage(null);
    }
    return () => clearInterval(interval);
  }, [shouldBlink, processedImage, processedImageNoblink]);

  const handleTrayTypeChange = (_, newType) => {
    if (newType !== null) setTrayType(newType);
  };

  const startWebcam = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: true,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setStream(mediaStream);
    } catch (error) {
      console.error("Webcam access error:", error);
      alert("Failed to access webcam");
    }
  };

  const stopWebcam = () => {
    stream?.getTracks().forEach((track) => track.stop());
    setStream(null);
  };

  const capture = () => {
    const canvas = document.createElement("canvas");
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg");
    dispatch(setCapturedImage({ module, image: dataUrl }));
    stopWebcam();
  };

  const handleUpload = (e) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      // Clear previous results
      dispatch(resetState({ module }));
      // Set new image
      dispatch(setCapturedImage({ module, image: event.target.result }));
      stopWebcam();
    };
    reader.readAsDataURL(e.target.files[0]);
  };

  const predict = async () => {
    if (!capturedImage) return alert("No image available!");

    const file = dataURLToFile(capturedImage, "image.jpg");

    try {
      setLoading(true);
      const predictRes = await uploadImage(file, module, trayType);
      console.log("✅ Upload Response:", predictRes);

      if (predictRes.status !== "success") {
        alert("Prediction failed: " + predictRes.message);
        setLoading(false);
        return;
      }

      dispatch(
        setProcessedImage({
          module,
          image: getPackagingImageUrl(predictRes.processed_image),
          imageNoblink: getPackagingImageUrl(
            predictRes.processed_image_noblink,
          ),
        }),
      );

      dispatch(
        setPredictionCount({
          module,
          detected: predictRes.detected_count,
          missing: predictRes.missing_count,
          misoriented: predictRes.misoriented_count || 0,
        }),
      );

      dispatch(
        setStatus({
          module,
          status:
            predictRes.missing_count === 0 &&
            (predictRes.misoriented_count || 0) === 0
              ? "PASS"
              : "FAIL",
          color:
            predictRes.missing_count === 0 &&
            (predictRes.misoriented_count || 0) === 0
              ? "green"
              : "red",
        }),
      );
      setLoading(false);
    } catch (err) {
      console.error("❌ Error during prediction:", err);
      alert("Prediction failed due to network or server error.");
      setLoading(false);
    }
  };

  const dataURLToFile = (dataUrl, filename) => {
    const [meta, content] = dataUrl.split(",");
    const mime = meta.match(/:(.*?);/)[1];
    const binary = atob(content);
    const array = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) array[i] = binary.charCodeAt(i);
    return new File([array], filename, { type: mime });
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.4 },
    },
  };

  const buttonVariants = {
    hover: { scale: 1.05, transition: { duration: 0.2 } },
    tap: { scale: 0.95 },
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { duration: 0.5, ease: "easeOut" },
    },
  };

  const statusIconVariants = {
    hidden: { scale: 0, rotate: -180 },
    visible: {
      scale: 1,
      rotate: 0,
      transition: {
        type: "spring",
        stiffness: 260,
        damping: 20,
      },
    },
  };

  const countVariants = {
    initial: { scale: 0.5, opacity: 0 },
    animate: {
      scale: 1,
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 200,
        damping: 15,
      },
    },
  };
  // Enhanced Loading Animation Component
  const LoadingAnimation = () => {
    const theme = useTheme();
    return (
      <motion.div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: "2rem",
        }}
      >
        {/* Animated Cable Icon */}
        <motion.div
          animate={{
            rotate: [0, 10, -10, 0],
            scale: [1, 1.1, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <Package
            size={80}
            color={theme.palette.primary.main}
            strokeWidth={2}
          />
        </motion.div>

        {/* Scanning Wave */}
        <Box
          sx={{
            position: "relative",
            width: "200px",
            height: "4px",
            bgcolor: "grey.200",
            borderRadius: "2px",
            overflow: "hidden",
          }}
        >
          <motion.div
            animate={{
              x: ["-100%", "200%"],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{
              position: "absolute",
              width: "50%",
              height: "100%",
              background:
                "linear-gradient(90deg, transparent, #1976d2, transparent)",
            }}
          />
        </Box>

        {/* Pulsing Dots */}
        <Box sx={{ display: "flex", gap: 1.5 }}>
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              animate={{
                scale: [1, 1.5, 1],
                opacity: [0.3, 1, 0.3],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                delay: i * 0.3,
              }}
              style={{
                width: "12px",
                height: "12px",
                borderRadius: "50%",
                backgroundColor: theme.palette.primary.main,
              }}
            />
          ))}
        </Box>

        <Typography variant="h6" color="primary" sx={{ fontWeight: 600 }}>
          Analyzing ...
        </Typography>
      </motion.div>
    );
  };

  return (
    <Box
      sx={{
        bgcolor: "background.default",
        color: "text.primary",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        p: 3,
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            mb: 3,
            px: 2,
            position: "relative", // important for centering
          }}
        >
          {/* LEFT — ICON */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <motion.div
              animate={{
                rotate: [0, 10, -10, 0],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <Package
                size={48}
                color={theme.palette.primary.main}
                strokeWidth={2}
              />
            </motion.div>
          </Box>

          {/* CENTER — TEXT */}
          <Typography
            variant="h4"
            sx={{
              position: "absolute",
              left: "50%",
              transform: "translateX(-50%)",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.2em",
              fontFamily: "'Oswald', sans-serif",
              background: `linear-gradient(90deg,
          ${theme.palette.primary.light} 0%,
          ${theme.palette.primary.main} 50%,
          ${theme.palette.secondary.main} 100%)`,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              textShadow: `0 0 20px ${alpha(theme.palette.primary.main, 0.5)}`,
            }}
          >
            PACKAGING INSPECTION
          </Typography>

          {/* RIGHT — LOGO + THEME TOGGLE */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <Box
              component="img"
              src={headerc4i4logo}
              alt="C4I4 Logo"
              sx={{
                height: 36,
                width: "auto",
                objectFit: "contain",
              }}
            />

            <IconButton
              onClick={toggleTheme}
              size="small"
              aria-label="toggle theme"
              sx={{
                ml: 1,
                bgcolor: "background.paper",
                color: "text.primary",
                boxShadow: 2,
                transition: "all 0.3s ease",
                "&:hover": {
                  bgcolor: alpha(theme.palette.primary.main, 0.08),
                  transform: "rotate(180deg)",
                },
              }}
            >
              {mode === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </IconButton>
          </motion.div>
        </Box>
      </motion.div>

      <motion.div
        initial="hidden"
        animate="visible"
        variants={containerVariants}
      >
        <Paper
          elevation={3}
          sx={{
            p: 3,
            borderRadius: 3,
          }}
        >
          <motion.div
            variants={itemVariants}
            initial="hidden"
            animate="visible"
          >
            <Box sx={{ display: "flex", justifyContent: "center", mb: 2 }}>
              <ToggleButtonGroup
                exclusive
                value={trayType}
                onChange={handleTrayTypeChange}
                aria-label="Tray Type"
                sx={{
                  "& .MuiToggleButton-root": {
                    borderColor: alpha(theme.palette.primary.main, 0.3),
                    "&.Mui-selected": {
                      bgcolor: alpha(theme.palette.primary.main, 0.1),
                      color: theme.palette.primary.main,
                      borderColor: theme.palette.primary.main,
                      "&:hover": {
                        bgcolor: alpha(theme.palette.primary.main, 0.2),
                      },
                    },
                  },
                }}
              >
                <ToggleButton value="blue">
                  <Package size={18} style={{ marginRight: 6 }} />
                  BLUE TRAY
                </ToggleButton>
                <ToggleButton value="white">
                  <Package size={18} style={{ marginRight: 6 }} />
                  WHITE TRAY
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>
          </motion.div>
          <Grid container spacing={4}>
            <Grid size={{ xs: 12, md: 8 }}>
              <motion.div variants={itemVariants}>
                <Box
                  sx={{
                    width: "100%",
                    aspectRatio: "16 / 9",
                    borderRadius: 2,
                    overflow: "hidden",
                    boxShadow: 3,
                    border: 2,
                    borderColor: "divider",
                    bgcolor: "background.paper",
                    position: "relative",
                  }}
                >
                  <AnimatePresence mode="wait">
                    {!capturedImage ? (
                      <motion.video
                        key="video"
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                          position: "absolute",
                          top: 0,
                          left: 0,
                        }}
                      />
                    ) : (
                      <motion.img
                        key="image"
                        src={blinkImage || processedImage || capturedImage}
                        alt="Captured"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.4 }}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                          position: "absolute",
                          top: 0,
                          left: 0,
                        }}
                      />
                    )}
                  </AnimatePresence>
                </Box>
              </motion.div>

              <motion.div variants={itemVariants}>
                <Stack
                  direction="row"
                  spacing={1}
                  mt={2}
                  useFlexGap
                  flexWrap="wrap"
                  sx={{ justifyContent: "center", alignItems: "center" }}
                >
                  <motion.div
                    variants={buttonVariants}
                    whileHover="hover"
                    whileTap="tap"
                  >
                    <Button
                      variant="outlined"
                      onClick={startWebcam}
                      startIcon={<Play size={18} />}
                      sx={{
                        color: theme.palette.primary.main,
                        borderColor: theme.palette.primary.main,
                        "&:hover": {
                          borderColor: theme.palette.primary.dark,
                          bgcolor: alpha(theme.palette.primary.main, 0.1),
                          boxShadow: `0 0 20px ${alpha(theme.palette.primary.main, 0.3)}`,
                        },
                      }}
                    >
                      START
                    </Button>
                  </motion.div>

                  <motion.div
                    variants={buttonVariants}
                    whileHover="hover"
                    whileTap="tap"
                  >
                    <Button
                      variant="outlined"
                      onClick={capture}
                      startIcon={<Camera size={18} />}
                      sx={{
                        color: theme.palette.secondary.main,
                        borderColor: theme.palette.secondary.main,
                        "&:hover": {
                          borderColor: theme.palette.secondary.dark,
                          bgcolor: alpha(theme.palette.secondary.main, 0.1),
                          boxShadow: `0 0 20px ${alpha(theme.palette.secondary.main, 0.3)}`,
                        },
                      }}
                    >
                      CAPTURE
                    </Button>
                  </motion.div>

                  <motion.div
                    variants={buttonVariants}
                    whileHover="hover"
                    whileTap="tap"
                  >
                    <Button
                      variant="outlined"
                      onClick={() => {
                        stopWebcam();
                        dispatch(resetState({ module }));
                      }}
                      startIcon={<Trash2 size={18} />}
                      sx={{
                        color: theme.palette.error.main,
                        borderColor: theme.palette.error.main,
                        "&:hover": {
                          borderColor: theme.palette.error.dark,
                          bgcolor: alpha(theme.palette.error.main, 0.1),
                          boxShadow: `0 0 20px ${alpha(theme.palette.error.main, 0.3)}`,
                        },
                      }}
                    >
                      CLEAR
                    </Button>
                  </motion.div>

                  <motion.div
                    variants={buttonVariants}
                    whileHover="hover"
                    whileTap="tap"
                  >
                    <Button
                      variant="outlined"
                      component="label"
                      startIcon={<Upload size={18} />}
                      sx={{
                        color: theme.palette.warning.main,
                        borderColor: theme.palette.warning.main,
                        "&:hover": {
                          borderColor: theme.palette.warning.dark,
                          bgcolor: alpha(theme.palette.warning.main, 0.1),
                          boxShadow: `0 0 20px ${alpha(theme.palette.warning.main, 0.3)}`,
                        },
                      }}
                    >
                      UPLOAD
                      <input type="file" hidden onChange={handleUpload} />
                    </Button>
                  </motion.div>

                  <motion.div
                    variants={buttonVariants}
                    whileHover="hover"
                    whileTap="tap"
                  >
                    <Button
                      variant="contained"
                      onClick={predict}
                      startIcon={<CheckCircle2 size={18} />}
                      sx={{
                        background: `linear-gradient(90deg, ${theme.palette.success.light} 0%, ${theme.palette.success.main} 100%)`,
                        color: "#fff",
                        fontWeight: 600,
                        "&:hover": {
                          background: `linear-gradient(90deg, ${theme.palette.success.main} 0%, ${theme.palette.success.dark} 100%)`,
                          boxShadow: `0 0 25px ${alpha(theme.palette.success.main, 0.5)}`,
                        },
                      }}
                    >
                      PREDICT
                    </Button>
                  </motion.div>
                </Stack>
              </motion.div>
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <motion.div variants={cardVariants}>
                <Card
                  sx={{
                    textAlign: "center",
                    mb: 2,
                    borderColor:
                      status === "PASS"
                        ? theme.palette.success.main
                        : status === "FAIL"
                          ? theme.palette.error.main
                          : "divider",
                    borderWidth: 2,
                    borderStyle: "solid",
                    boxShadow:
                      status === "PASS"
                        ? `0 8px 32px ${alpha(theme.palette.success.main, 0.3)}`
                        : status === "FAIL"
                          ? `0 8px 32px ${alpha(theme.palette.error.main, 0.3)}`
                          : 3,
                  }}
                >
                  <CardContent>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 300,
                        letterSpacing: 1,
                      }}
                    >
                      INSPECTION STATUS
                    </Typography>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={status}
                        variants={statusIconVariants}
                        initial="hidden"
                        animate="visible"
                        exit="hidden"
                        style={{
                          display: "flex",
                          justifyContent: "center",
                          marginTop: 1,
                        }}
                      >
                        {status === "PASS" ? (
                          <CheckCircle2
                            size={36}
                            color={theme.palette.success.main}
                            strokeWidth={2}
                          />
                        ) : status === "FAIL" ? (
                          <XCircle
                            size={36}
                            color={theme.palette.error.main}
                            strokeWidth={2}
                          />
                        ) : (
                          <AlertTriangle
                            size={36}
                            color={theme.palette.text.secondary}
                            strokeWidth={2}
                          />
                        )}
                      </motion.div>
                    </AnimatePresence>
                    <motion.div
                      key={`status-${status}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                    >
                      <Typography
                        variant="h3"
                        mt={1}
                        sx={{
                          color:
                            status === "PASS"
                              ? theme.palette.success.main
                              : status === "FAIL"
                                ? theme.palette.error.main
                                : "text.secondary",
                          fontWeight: 800,
                          textShadow:
                            status === "PASS"
                              ? `0 0 20px ${alpha(theme.palette.success.main, 0.5)}`
                              : status === "FAIL"
                                ? `0 0 20px ${alpha(theme.palette.error.main, 0.5)}`
                                : "none",
                        }}
                      >
                        {status || "N/A"}
                      </Typography>
                    </motion.div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div variants={cardVariants} transition={{ delay: 0.1 }}>
                <Card
                  sx={{
                    textAlign: "center",
                    mb: 2,
                    borderColor: "divider",
                    borderWidth: 2,
                    borderStyle: "solid",
                    boxShadow: 3,
                  }}
                >
                  <CardContent>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        mb: 1,
                      }}
                    >
                      <PackageCheck
                        size={24}
                        color={theme.palette.success.main}
                        style={{ marginRight: 8 }}
                      />
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 600,
                          letterSpacing: 1,
                        }}
                      >
                        ITEM PRESENT
                      </Typography>
                    </Box>
                    <motion.div
                      key={`detected-${detectedCount}`}
                      variants={countVariants}
                      initial="initial"
                      animate="animate"
                    >
                      <Typography
                        variant="h2"
                        sx={{
                          color: "#10b981",
                          fontWeight: 900,
                          textShadow: "0 0 30px rgba(16, 185, 129, 0.6)",
                        }}
                      >
                        {detectedCount || 0}
                      </Typography>
                    </motion.div>

                    <Box
                      sx={{
                        height: 1,
                        bgcolor: "rgba(148, 163, 184, 0.2)",
                        my: 2,
                      }}
                    />

                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        mb: 2,
                      }}
                    >
                      <PackageX
                        size={24}
                        color="#ef4444"
                        style={{ marginRight: 8 }}
                      />
                      <Typography
                        variant="h6"
                        sx={{
                          color: "#e2e8f0",
                          fontWeight: 600,
                          letterSpacing: 1,
                        }}
                      >
                        ITEM MISSING
                      </Typography>
                    </Box>
                    <motion.div
                      key={`missing-${missingCount}`}
                      variants={countVariants}
                      initial="initial"
                      animate="animate"
                    >
                      <Typography
                        variant="h2"
                        sx={{
                          color: "#ef4444",
                          fontWeight: 900,
                          textShadow: "0 0 30px rgba(239, 68, 68, 0.6)",
                        }}
                      >
                        {missingCount || 0}
                      </Typography>
                    </motion.div>

                    <Box
                      sx={{
                        height: 1,
                        bgcolor: "rgba(148, 163, 184, 0.2)",
                        my: 2,
                      }}
                    />

                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        mb: 2,
                      }}
                    >
                      <RotateCw
                        size={24}
                        color="#f59e0b"
                        style={{ marginRight: 8 }}
                      />
                      <Typography
                        variant="h6"
                        sx={{
                          color: "#e2e8f0",
                          fontWeight: 600,
                          letterSpacing: 1,
                        }}
                      >
                        ITEM MISORIENTED
                      </Typography>
                    </Box>
                    <motion.div
                      key={`misoriented-${misorientedCount}`}
                      variants={countVariants}
                      initial="initial"
                      animate="animate"
                    >
                      <Typography
                        variant="h2"
                        sx={{
                          color: "#f59e0b",
                          fontWeight: 900,
                          textShadow: "0 0 30px rgba(245, 158, 11, 0.6)",
                        }}
                      >
                        {misorientedCount || 0}
                      </Typography>
                    </motion.div>
                  </CardContent>
                </Card>
              </motion.div>
            </Grid>

            {loading && (
              <Backdrop
                open
                sx={{
                  color: "#fff",
                  zIndex: (theme) => theme.zIndex.drawer + 1,
                  backdropFilter: "blur(4px)",
                }}
              >
                <LoadingAnimation />
              </Backdrop>
            )}
          </Grid>
        </Paper>
      </motion.div>

      {/* Footer */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        style={{ marginTop: 5 }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          justifyContent="center"
          alignItems="center"
        >
          <motion.div
            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          >
            <img
              src={c4i4logo} // or imported image
              alt="Shield"
              width={25}
              height={25}
            />
          </motion.div>

          <Typography
            variant="body2"
            sx={{
              color: "text.secondary",
              fontWeight: 500,
              letterSpacing: 1,
            }}
          >
            © 2026{" "}
            <Link
              href="https://c4i4.org/"
              target="_blank"
              rel="noopener noreferrer"
              underline="hover"
              color="primary"
            >
              C4i4 Lab{" "}
            </Link>
            • Vision Lab
          </Typography>
        </Stack>
      </motion.div>
    </Box>
  );
};

export default TrayPackaging;
